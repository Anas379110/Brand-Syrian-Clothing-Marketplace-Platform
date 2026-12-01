import {Module} from '@nestjs/common';
import {ConfigModule} from '@nestjs/config';
import {APP_GUARD} from '@nestjs/core';
import {ThrottlerGuard, ThrottlerModule} from '@nestjs/throttler';
import {HealthModule} from './health/health.module';
import {IdentityModule} from './identity/identity.module';
import {JwtAuthGuard} from './identity/jwt-auth.guard';
import {RolesGuard} from './identity/roles.guard';
import {PrismaModule} from './prisma/prisma.module';
import {VendorsModule} from './vendors/vendors.module';
import {CatalogModule} from './catalog/catalog.module';
import {OrdersModule} from './orders/orders.module';
import {ReviewsModule} from './reviews/reviews.module';

@Module({
  imports: [
    ConfigModule.forRoot({isGlobal: true, cache: true}),
    ThrottlerModule.forRoot([{name: 'default', ttl: 60_000, limit: 100}]),
    PrismaModule,
    HealthModule,
    IdentityModule,
    VendorsModule,
    CatalogModule,
    OrdersModule,
    ReviewsModule,
  ],
  providers: [
    {provide: APP_GUARD, useClass: ThrottlerGuard},
    {provide: APP_GUARD, useClass: JwtAuthGuard},
    {provide: APP_GUARD, useClass: RolesGuard},
  ],
})
export class AppModule {}
