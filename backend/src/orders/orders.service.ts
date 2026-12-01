import {ConflictException, ForbiddenException, Injectable, NotFoundException} from '@nestjs/common';
import {
  EscrowStatus,
  Order,
  OrderStatus,
  Prisma,
  ProductStatus,
} from '@prisma/client';
import {PrismaService} from '../prisma/prisma.service';
import {AddressDto, PlaceOrderDto, ResolveDisputeDto} from './dto';

export class OrderError extends Error {}

const orderInclude = {
  items: {include: {product: {select: {id: true, slug: true, titleAr: true, titleEn: true}}}},
  payment: true,
} satisfies Prisma.OrderInclude;

export type OrderWithDetails = Prisma.OrderGetPayload<{include: typeof orderInclude}>;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Places an order atomically: stock is decremented with a conditional update
   * inside one transaction, so two concurrent buyers cannot oversell an item.
   * Prices and totals always come from the database, never from the client.
   */
  async place(buyerId: string, dto: PlaceOrderDto): Promise<OrderWithDetails> {
    const productIds = dto.items.map((i) => i.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new ConflictException('duplicate product in order');
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const products = await tx.product.findMany({where: {id: {in: productIds}}});
        const byId = new Map(products.map((p) => [p.id, p]));
        let totalCents = 0;
        for (const item of dto.items) {
          const product = byId.get(item.productId);
          if (!product || product.status !== ProductStatus.ACTIVE) {
            throw new OrderError(`product unavailable: ${item.productId}`);
          }
          const decremented = await tx.product.updateMany({
            where: {id: product.id, stock: {gte: item.quantity}},
            data: {stock: {decrement: item.quantity}},
          });
          if (decremented.count !== 1) {
            throw new OrderError(`insufficient stock: ${product.titleEn}`);
          }
          totalCents += product.priceCents * item.quantity;
        }
        const order = await tx.order.create({
          data: {
            buyerId,
            totalCents,
            currency: 'SYP',
            addressJson: dto.address as unknown as Prisma.InputJsonValue,
            items: {
              create: dto.items.map((item) => {
                const product = byId.get(item.productId)!;
                return {
                  productId: product.id,
                  vendorId: product.vendorId,
                  quantity: item.quantity,
                  unitPriceCents: product.priceCents,
                };
              }),
            },
            payment: {
              create: {
                method: dto.paymentMethod,
                status: EscrowStatus.HELD,
                amountCents: totalCents,
                // Simulated provider reference: no real payment credentials exist.
                providerRef: `SIM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
              },
            },
          },
          include: orderInclude,
        });
        await tx.auditLog.create({
          data: {actorId: buyerId, action: 'order.create', entity: 'order', entityId: order.id},
        });
        return order;
      });
    } catch (error) {
      if (error instanceof OrderError) throw new ConflictException(error.message);
      throw error;
    }
  }

  async ownOrders(buyerId: string): Promise<Order[]> {
    return this.prisma.order.findMany({
      where: {buyerId},
      orderBy: {createdAt: 'desc'},
      include: {items: true, payment: true},
    });
  }

  async ownOrder(buyerId: string, orderId: string): Promise<OrderWithDetails> {
    const order = await this.prisma.order.findUnique({where: {id: orderId}, include: orderInclude});
    if (!order || order.buyerId !== buyerId) throw new NotFoundException('order not found');
    return order;
  }

  /** Orders that contain at least one item from this vendor's store. */
  async vendorOrders(userId: string): Promise<Order[]> {
    const profile = await this.prisma.vendorProfile.findUnique({where: {userId}});
    if (!profile) throw new NotFoundException('no store for this account');
    return this.prisma.order.findMany({
      where: {items: {some: {vendorId: profile.id}}},
      orderBy: {createdAt: 'desc'},
      include: {items: {where: {vendorId: profile.id}}, payment: true},
    });
  }

  private async transition(
    actorId: string,
    orderId: string,
    from: OrderStatus[],
    to: OrderStatus,
    action: string,
  ): Promise<OrderWithDetails> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({where: {id: orderId}});
      if (!order) throw new NotFoundException('order not found');
      if (!from.includes(order.status)) {
        throw new ConflictException(`cannot ${action} an order in status ${order.status}`);
      }
      await tx.order.update({where: {id: orderId}, data: {status: to}});
      await tx.auditLog.create({data: {actorId, action, entity: 'order', entityId: orderId}});
      return tx.order.findUniqueOrThrow({where: {id: orderId}, include: orderInclude});
    });
  }

  private async vendorOwnsOrderItem(userId: string, orderId: string): Promise<void> {
    const profile = await this.prisma.vendorProfile.findUnique({where: {userId}});
    if (!profile) throw new NotFoundException('no store for this account');
    const item = await this.prisma.orderItem.findFirst({where: {orderId, vendorId: profile.id}});
    if (!item) throw new NotFoundException('order not found');
  }

  // Demo simplification: any vendor with items in the order advances it.
  vendorConfirm(userId: string, orderId: string): Promise<OrderWithDetails> {
    return this.vendorOwnsOrderItem(userId, orderId).then(() =>
      this.transition(userId, orderId, [OrderStatus.PENDING], OrderStatus.CONFIRMED, 'order.confirm'),
    );
  }

  vendorShip(userId: string, orderId: string): Promise<OrderWithDetails> {
    return this.vendorOwnsOrderItem(userId, orderId).then(() =>
      this.transition(userId, orderId, [OrderStatus.CONFIRMED], OrderStatus.SHIPPED, 'order.ship'),
    );
  }

  /** Delivery confirmation releases the simulated escrow to the vendor. */
  async confirmDelivery(buyerId: string, orderId: string): Promise<OrderWithDetails> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({where: {id: orderId}, include: {payment: true}});
      if (!order || order.buyerId !== buyerId) throw new NotFoundException('order not found');
      if (order.status !== OrderStatus.SHIPPED) {
        throw new ConflictException(`cannot confirm delivery in status ${order.status}`);
      }
      if (order.payment?.status !== EscrowStatus.HELD) {
        throw new ConflictException('escrow is not held');
      }
      await tx.order.update({where: {id: orderId}, data: {status: OrderStatus.DELIVERED}});
      await tx.escrowPayment.update({
        where: {orderId},
        data: {status: EscrowStatus.RELEASED, resolvedAt: new Date()},
      });
      await tx.auditLog.create({data: {actorId: buyerId, action: 'order.deliver', entity: 'order', entityId: orderId}});
      return tx.order.findUniqueOrThrow({where: {id: orderId}, include: orderInclude});
    });
  }

  /** Buyer cancels before the store confirms; escrow refunds and stock returns. */
  async cancel(buyerId: string, orderId: string): Promise<OrderWithDetails> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({where: {id: orderId}, include: {items: true, payment: true}});
      if (!order || order.buyerId !== buyerId) throw new NotFoundException('order not found');
      if (order.status !== OrderStatus.PENDING) {
        throw new ConflictException(`cannot cancel an order in status ${order.status}`);
      }
      for (const item of order.items) {
        await tx.product.update({where: {id: item.productId}, data: {stock: {increment: item.quantity}}});
      }
      await tx.order.update({where: {id: orderId}, data: {status: OrderStatus.CANCELLED}});
      await tx.escrowPayment.update({
        where: {orderId},
        data: {status: EscrowStatus.REFUNDED, resolvedAt: new Date()},
      });
      await tx.auditLog.create({data: {actorId: buyerId, action: 'order.cancel', entity: 'order', entityId: orderId}});
      return tx.order.findUniqueOrThrow({where: {id: orderId}, include: orderInclude});
    });
  }

  async dispute(buyerId: string, orderId: string): Promise<OrderWithDetails> {
    const order = await this.prisma.order.findUnique({where: {id: orderId}});
    if (!order || order.buyerId !== buyerId) throw new NotFoundException('order not found');
    return this.transition(buyerId, orderId, [OrderStatus.CONFIRMED, OrderStatus.SHIPPED], OrderStatus.DISPUTED, 'order.dispute');
  }

  /** Admin resolves a dispute: refund the buyer or release to the vendor. */
  async resolveDispute(adminId: string, orderId: string, dto: ResolveDisputeDto): Promise<OrderWithDetails> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({where: {id: orderId}, include: {items: true, payment: true}});
      if (!order) throw new NotFoundException('order not found');
      if (order.status !== OrderStatus.DISPUTED) {
        throw new ConflictException(`order is not disputed (status ${order.status})`);
      }
      if (order.payment?.status !== EscrowStatus.HELD) {
        throw new ConflictException('escrow is not held');
      }
      if (dto.action === 'refund') {
        for (const item of order.items) {
          await tx.product.update({where: {id: item.productId}, data: {stock: {increment: item.quantity}}});
        }
        await tx.order.update({where: {id: orderId}, data: {status: OrderStatus.REFUNDED}});
        await tx.escrowPayment.update({where: {orderId}, data: {status: EscrowStatus.REFUNDED, resolvedAt: new Date()}});
      } else {
        await tx.order.update({where: {id: orderId}, data: {status: OrderStatus.DELIVERED}});
        await tx.escrowPayment.update({where: {orderId}, data: {status: EscrowStatus.RELEASED, resolvedAt: new Date()}});
      }
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: `order.resolve-${dto.action}`,
          entity: 'order',
          entityId: orderId,
          metaJson: dto.note ? {note: dto.note} : undefined,
        },
      });
      return tx.order.findUniqueOrThrow({where: {id: orderId}, include: orderInclude});
    });
  }

  async adminList(status?: OrderStatus): Promise<Order[]> {
    return this.prisma.order.findMany({
      where: status ? {status} : {},
      orderBy: {createdAt: 'desc'},
      include: {items: true, payment: true},
    });
  }
}
