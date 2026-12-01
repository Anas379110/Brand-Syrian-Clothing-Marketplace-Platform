import {ConflictException, Injectable, NotFoundException} from '@nestjs/common';
import {Prisma, ProductStatus, Review} from '@prisma/client';
import {PrismaService} from '../prisma/prisma.service';
import {CreateReviewDto} from './dto';

export interface ReviewSummary {
  average: number | null;
  count: number;
}

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  /** One review per buyer per product; only for products visible on the storefront. */
  async create(authorId: string, productSlug: string, dto: CreateReviewDto): Promise<Review> {
    const product = await this.prisma.product.findFirst({where: {slug: productSlug, status: ProductStatus.ACTIVE}});
    if (!product) throw new NotFoundException('product not found');
    try {
      const review = await this.prisma.review.create({
        data: {productId: product.id, authorId, rating: dto.rating, body: dto.body},
      });
      await this.prisma.auditLog.create({
        data: {actorId: authorId, action: 'review.create', entity: 'review', entityId: review.id},
      });
      return review;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('you already reviewed this product');
      }
      throw error;
    }
  }

  async listForProduct(productSlug: string): Promise<{reviews: Review[]; summary: ReviewSummary}> {
    const product = await this.prisma.product.findFirst({where: {slug: productSlug, status: ProductStatus.ACTIVE}});
    if (!product) throw new NotFoundException('product not found');
    const reviews = await this.prisma.review.findMany({
      where: {productId: product.id},
      orderBy: {createdAt: 'desc'},
      include: {author: {select: {displayName: true}}},
    });
    const count = reviews.length;
    const average = count === 0 ? null : reviews.reduce((sum, r) => sum + r.rating, 0) / count;
    return {reviews, summary: {average, count}};
  }
}
