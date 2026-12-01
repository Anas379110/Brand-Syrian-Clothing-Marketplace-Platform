import {Body, Controller, Get, Param, Post} from '@nestjs/common';
import {Review, Role} from '@prisma/client';
import {CurrentUser} from '../identity/current-user.decorator';
import type {AuthUser} from '../identity/jwt-auth.guard';
import {Public} from '../identity/public.decorator';
import {Roles} from '../identity/roles.decorator';
import {CreateReviewDto} from './dto';
import {ReviewsService, ReviewSummary} from './reviews.service';

@Controller('products/:slug/reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Public()
  @Get()
  list(@Param('slug') slug: string): Promise<{reviews: Review[]; summary: ReviewSummary}> {
    return this.reviews.listForProduct(slug);
  }

  @Roles(Role.BUYER, Role.ADMIN)
  @Post()
  create(@CurrentUser() user: AuthUser, @Param('slug') slug: string, @Body() dto: CreateReviewDto): Promise<Review> {
    return this.reviews.create(user.id, slug, dto);
  }
}
