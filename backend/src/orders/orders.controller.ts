import {Body, Controller, Get, Param, ParseUUIDPipe, Post, Query} from '@nestjs/common';
import {Order, OrderStatus, Role} from '@prisma/client';
import {CurrentUser} from '../identity/current-user.decorator';
import type {AuthUser} from '../identity/jwt-auth.guard';
import {Roles} from '../identity/roles.decorator';
import {PlaceOrderDto, ResolveDisputeDto} from './dto';
import {OrdersService, OrderWithDetails} from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Roles(Role.BUYER, Role.ADMIN)
  @Post()
  place(@CurrentUser() user: AuthUser, @Body() dto: PlaceOrderDto): Promise<OrderWithDetails> {
    return this.orders.place(user.id, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<Order[]> {
    return this.orders.ownOrders(user.id);
  }

  @Get(':id')
  detail(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderWithDetails> {
    return this.orders.ownOrder(user.id, id);
  }

  @Post(':id/confirm-delivery')
  confirmDelivery(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderWithDetails> {
    return this.orders.confirmDelivery(user.id, id);
  }

  @Post(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderWithDetails> {
    return this.orders.cancel(user.id, id);
  }

  @Post(':id/dispute')
  dispute(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderWithDetails> {
    return this.orders.dispute(user.id, id);
  }
}

@Roles(Role.VENDOR)
@Controller('vendor/orders')
export class VendorOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<Order[]> {
    return this.orders.vendorOrders(user.id);
  }

  @Post(':id/confirm')
  confirm(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderWithDetails> {
    return this.orders.vendorConfirm(user.id, id);
  }

  @Post(':id/ship')
  ship(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderWithDetails> {
    return this.orders.vendorShip(user.id, id);
  }
}

@Roles(Role.ADMIN)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@Query('status') status?: OrderStatus): Promise<Order[]> {
    return this.orders.adminList(status);
  }

  @Post(':id/resolve-dispute')
  resolve(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveDisputeDto,
  ): Promise<OrderWithDetails> {
    return this.orders.resolveDispute(admin.id, id, dto);
  }
}
