import {Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query} from '@nestjs/common';
import {Category, Product, ProductStatus, Role} from '@prisma/client';
import {CurrentUser} from '../identity/current-user.decorator';
import type {AuthUser} from '../identity/jwt-auth.guard';
import {Public} from '../identity/public.decorator';
import {Roles} from '../identity/roles.decorator';
import {CatalogService, ProductPage} from './catalog.service';
import {CreateCategoryDto, CreateProductDto, ListProductsQuery, UpdateProductDto} from './dto';

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Get('categories')
  categories(): Promise<Category[]> {
    return this.catalog.listCategories();
  }

  @Roles(Role.ADMIN)
  @Post('admin/categories')
  createCategory(@CurrentUser() admin: AuthUser, @Body() dto: CreateCategoryDto): Promise<Category> {
    return this.catalog.createCategory(admin.id, dto);
  }

  @Public()
  @Get('products')
  products(@Query() query: ListProductsQuery): Promise<ProductPage> {
    return this.catalog.listPublic(query);
  }

  @Public()
  @Get('products/:slug')
  productBySlug(@Param('slug') slug: string): Promise<Product> {
    return this.catalog.publicBySlug(slug);
  }

  @Roles(Role.VENDOR)
  @Post('vendor/products')
  createProduct(@CurrentUser() user: AuthUser, @Body() dto: CreateProductDto): Promise<Product> {
    return this.catalog.createProduct(user.id, dto);
  }

  @Roles(Role.VENDOR)
  @Get('vendor/products')
  ownProducts(@CurrentUser() user: AuthUser): Promise<Product[]> {
    return this.catalog.ownProducts(user.id);
  }

  @Roles(Role.VENDOR)
  @Patch('vendor/products/:id')
  updateProduct(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ): Promise<Product> {
    return this.catalog.updateProduct(user.id, id, dto);
  }

  @Roles(Role.VENDOR)
  @Post('vendor/products/:id/publish')
  publish(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<Product> {
    return this.catalog.setStatus(user.id, id, ProductStatus.ACTIVE);
  }

  @Roles(Role.VENDOR)
  @Post('vendor/products/:id/archive')
  archive(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<Product> {
    return this.catalog.setStatus(user.id, id, ProductStatus.ARCHIVED);
  }
}
