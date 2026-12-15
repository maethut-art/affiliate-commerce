import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EventBus } from '../../common/events/event-bus.service';
import { ConflictError, NotFoundError } from '../../common/exceptions/domain.exception';
import { gpRateFor } from '../fees/fees.rules';
import { FeeSettingsService } from '../fees/fee-settings.service';
import { GpRatesService } from '../fees/gp-rates.service';
import { ProductsService } from '../products/products.service';
import type { Order, OrderStatus } from './entities/order.entity';
import { buildOrders, type CartLine, changeStatus, type OrderActor } from './orders.rules';
import { OrdersRepository } from './orders.repository';

@Injectable()
export class OrdersService {
  constructor(
    private readonly orders: OrdersRepository,
    private readonly products: ProductsService,
    private readonly gp: GpRatesService,
    private readonly feeSettings: FeeSettingsService,
    private readonly events: EventBus,
  ) {}

  async checkout(buyerId: string, lines: CartLine[], refCode: string | null): Promise<Order[]> {
    const products = await this.products.findManyByIds([...new Set(lines.map((l) => l.productId))]);
    const [gp, fees] = await Promise.all([this.gp.getTable(), this.feeSettings.get()]);
    const orders = buildOrders({
      buyerId,
      lines,
      products,
      refCode: refCode?.trim() || null,
      gpBpsFor: (categoryId) => gpRateFor(gp, categoryId),
      fees,
      newId: randomUUID,
      now: new Date(),
    });
    await this.orders.placeOrders(orders);

    for (const o of orders) {
      await this.events.publish({
        type: 'order.placed',
        orderId: o.id,
        buyerId: o.buyerId,
        sellerId: o.sellerId,
        refCode: o.refCode,
        total: o.total,
        items: o.items.map((i) => ({
          productId: i.productId,
          productName: i.name,
          categoryId: i.categoryId,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
        })),
        occurredAt: o.createdAt.toISOString(),
      });
    }
    return orders;
  }

  listForBuyer(buyerId: string) {
    return this.orders.listByBuyer(buyerId);
  }

  listForSeller(sellerId: string) {
    return this.orders.listBySeller(sellerId);
  }

  async changeStatus(orderId: string, to: OrderStatus, actor: OrderActor, actorId: string): Promise<Order> {
    const current = await this.orders.findById(orderId);
    if (!current) throw new NotFoundError('Order not found');
    const next = changeStatus(current, to, actor, actorId, new Date());
    if (!(await this.orders.updateStatus(next, current.status))) {
      throw new ConflictError('Order was changed by someone else, please reload', 'stale_order');
    }
    await this.events.publish({ type: 'order.status_changed', orderId: next.id, status: next.status, occurredAt: next.updatedAt.toISOString() });
    return next;
  }
}
