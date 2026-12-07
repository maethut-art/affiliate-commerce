import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { ConflictError } from '../../common/exceptions/domain.exception';
// Stock lives in the catalog's table; reserving it atomically with the order needs the same transaction.
// When catalog becomes its own service this turns into a reservation call + compensation.
import { products } from '../products/entities/product.entity';
import { type Order, orderItems, orders, type OrderStatus } from './entities/order.entity';

@Injectable()
export class OrdersRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /** Atomically reserves stock and inserts the orders. Throws ConflictError if stock ran out. */
  async placeOrders(list: Order[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      for (const order of list) {
        for (const item of order.items) {
          const updated = await tx
            .update(products)
            .set({ stock: sql`${products.stock} - ${item.quantity}` })
            .where(and(eq(products.id, item.productId), gte(products.stock, item.quantity)))
            .returning({ id: products.id });
          if (updated.length === 0) throw new ConflictError(`"${item.name}" just sold out`, 'insufficient_stock');
        }
        const { items, ...row } = order;
        await tx.insert(orders).values(row);
        await tx.insert(orderItems).values(items.map((i) => ({ ...i, orderId: order.id })));
      }
    });
  }

  async findById(id: string): Promise<Order | null> {
    const [row] = await this.db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!row) return null;
    return (await this.withItems([row]))[0];
  }

  async listByBuyer(buyerId: string): Promise<Order[]> {
    return this.withItems(await this.db.select().from(orders).where(eq(orders.buyerId, buyerId)).orderBy(desc(orders.createdAt)));
  }

  async listBySeller(sellerId: string): Promise<Order[]> {
    return this.withItems(await this.db.select().from(orders).where(eq(orders.sellerId, sellerId)).orderBy(desc(orders.createdAt)));
  }

  /**
   * Persists a status change if the stored status still equals `from` (optimistic lock).
   * Restocks items when moving to CANCELLED. Returns false if someone else changed it first.
   */
  async updateStatus(order: Order, from: OrderStatus): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const updated = await tx
        .update(orders)
        .set({ status: order.status, updatedAt: order.updatedAt })
        .where(and(eq(orders.id, order.id), eq(orders.status, from)))
        .returning({ id: orders.id });
      if (updated.length === 0) return false;
      if (order.status === 'CANCELLED') {
        for (const item of order.items) {
          await tx
            .update(products)
            .set({ stock: sql`${products.stock} + ${item.quantity}` })
            .where(eq(products.id, item.productId));
        }
      }
      return true;
    });
  }

  private async withItems(rows: (typeof orders.$inferSelect)[]): Promise<Order[]> {
    if (rows.length === 0) return [];
    const items = await this.db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((r) => r.id)));
    return rows.map((r) => ({
      ...r,
      items: items.filter((i) => i.orderId === r.id).map(({ orderId, ...i }) => i),
    }));
  }
}
