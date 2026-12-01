import {ForbiddenException, Injectable, NotFoundException} from '@nestjs/common';
import {Category, Prisma, Product, ProductStatus, VendorStatus} from '@prisma/client';
import {PrismaService} from '../prisma/prisma.service';
import {CreateCategoryDto, CreateProductDto, ListProductsQuery, UpdateProductDto} from './dto';

function slugify(text: string): string {
  const ascii = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii.length >= 2 ? ascii.slice(0, 48) : 'item';
}

export interface ProductPage {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories(): Promise<Category[]> {
    return this.prisma.category.findMany({orderBy: {nameEn: 'asc'}});
  }

  async createCategory(adminId: string, dto: CreateCategoryDto): Promise<Category> {
    const category = await this.prisma.category.create({data: dto});
    await this.prisma.auditLog.create({
      data: {actorId: adminId, action: 'category.create', entity: 'category', entityId: category.id},
    });
    return category;
  }

  /** Only an approved store can list products for sale. */
  private async approvedVendorId(userId: string): Promise<string> {
    const profile = await this.prisma.vendorProfile.findUnique({where: {userId}});
    if (!profile) throw new NotFoundException('no store for this account');
    if (profile.status !== VendorStatus.APPROVED) {
      throw new ForbiddenException('store is not approved yet');
    }
    return profile.id;
  }

  async createProduct(userId: string, dto: CreateProductDto): Promise<Product> {
    const vendorId = await this.approvedVendorId(userId);
    await this.prisma.category.findUniqueOrThrow({where: {id: dto.categoryId}}).catch(() => {
      throw new NotFoundException('category not found');
    });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const suffix = Math.random().toString(36).slice(2, 8);
      try {
        const product = await this.prisma.product.create({
          data: {...dto, vendorId, slug: `${slugify(dto.titleEn)}-${suffix}`},
        });
        await this.prisma.auditLog.create({
          data: {actorId: userId, action: 'product.create', entity: 'product', entityId: product.id},
        });
        return product;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') continue;
        throw error;
      }
    }
    throw new ForbiddenException('could not allocate a product slug');
  }

  async ownProducts(userId: string): Promise<Product[]> {
    const vendorId = await this.approvedVendorId(userId);
    return this.prisma.product.findMany({where: {vendorId}, orderBy: {createdAt: 'desc'}});
  }

  async updateProduct(userId: string, productId: string, dto: UpdateProductDto): Promise<Product> {
    const vendorId = await this.approvedVendorId(userId);
    const product = await this.prisma.product.findUnique({where: {id: productId}});
    if (!product || product.vendorId !== vendorId) throw new NotFoundException('product not found');
    const updated = await this.prisma.product.update({where: {id: productId}, data: dto});
    await this.prisma.auditLog.create({
      data: {actorId: userId, action: 'product.update', entity: 'product', entityId: productId},
    });
    return updated;
  }

  async setStatus(userId: string, productId: string, status: ProductStatus): Promise<Product> {
    const vendorId = await this.approvedVendorId(userId);
    const product = await this.prisma.product.findUnique({where: {id: productId}});
    if (!product || product.vendorId !== vendorId) throw new NotFoundException('product not found');
    const updated = await this.prisma.product.update({where: {id: productId}, data: {status}});
    await this.prisma.auditLog.create({
      data: {actorId: userId, action: `product.${status.toLowerCase()}`, entity: 'product', entityId: productId},
    });
    return updated;
  }

  /** Public storefront: active products only, never drafts or archived stock. */
  async listPublic(query: ListProductsQuery): Promise<ProductPage> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.ACTIVE,
      ...(query.category ? {category: {slug: query.category}} : {}),
      ...(query.vendor ? {vendor: {slug: query.vendor}} : {}),
      ...(query.q
        ? {
            OR: [
              {titleAr: {contains: query.q, mode: 'insensitive'}},
              {titleEn: {contains: query.q, mode: 'insensitive'}},
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: {createdAt: 'desc'},
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {images: {orderBy: {position: 'asc'}}, category: {select: {slug: true}}},
      }),
      this.prisma.product.count({where}),
    ]);
    return {items, page, pageSize, total};
  }

  async publicBySlug(slug: string): Promise<Product> {
    const product = await this.prisma.product.findFirst({
      where: {slug, status: ProductStatus.ACTIVE},
      include: {images: {orderBy: {position: 'asc'}}, category: {select: {slug: true}}, vendor: {select: {storeName: true, slug: true}}},
    });
    if (!product) throw new NotFoundException('product not found');
    return product;
  }
}
