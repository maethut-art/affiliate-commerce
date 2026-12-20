import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, getTableColumns, ilike, ne, sql } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
// A shop profile reads across the catalog, orders and commissions; joins go through their entities.
import { commissions } from '../commissions/entities/commission.entity';
import { orderItems, orders, ORDER_STATUSES, type OrderStatus } from '../orders/entities/order.entity';
import { products } from '../products/entities/product.entity';
import { users } from '../users/entities/user.entity';

export interface Shop {
  id: string;
  name: string;
  email: string;
  joinedAt: Date;
}

/** Money and orders for one shop, for admins. Cancelled orders are left out of the money. */
export interface ShopStats {
  products: number;
  liveProducts: number;
  sold: number;
  orders: Record<OrderStatus, number>;
  sales: number;
  platformFees: number;
  affiliateCommission: number;
}

const fees = sql<number>`coalesce(sum(${orders.gpAmount} + ${orders.paymentFeeAmount} + ${orders.orderFeeAmount} + ${orders.vatAmount}), 0)`.mapWith(Number);

@Injectable()
export class ShopsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /** A seller account, or null if there is none with this id. */
  async findShop(id: string): Promise<Shop | null> {
    const [row] = await this.db
      .select({ id: users.id, name: users.name, email: users.email, joinedAt: users.createdAt })
      .from(users)
      .where(and(eq(users.id, id), eq(users.role, 'SELLER')))
      .limit(1);
    return row ?? null;
  }

  /** Shops whose name contains `q` (case ignored), A to Z. */
  searchShops(q: string, limit: number): Promise<Shop[]> {
    const pattern = `%${q.replace(/[%_\\]/g, '\\$&')}%`;
    return this.db
      .select({ id: users.id, name: users.name, email: users.email, joinedAt: users.createdAt })
      .from(users)
      .where(and(eq(users.role, 'SELLER'), ilike(users.name, pattern)))
      .orderBy(users.name)
      .limit(limit);
  }

  listShops(): Promise<Shop[]> {
    return this.db
      .select({ id: users.id, name: users.name, email: users.email, joinedAt: users.createdAt })
      .from(users)
      .where(eq(users.role, 'SELLER'))
      .orderBy(users.name);
  }

  /** The shop's products with how many of each were sold (units in orders that weren't cancelled), best sellers first. */
  async products(sellerId: string, opts: { includeHidden: boolean }) {
    const sold = this.db
      .select({ productId: orderItems.productId, sold: sql<number>`sum(${orderItems.quantity})`.mapWith(Number).as('sold') })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(eq(orders.sellerId, sellerId), ne(orders.status, 'CANCELLED')))
      .groupBy(orderItems.productId)
      .as('sold');
    const rows = await this.db
      .select({ ...getTableColumns(products), sold: sql<number>`coalesce(${sold.sold}, 0)`.mapWith(Number) })
      .from(products)
      .leftJoin(sold, eq(sold.productId, products.id))
      .where(and(eq(products.sellerId, sellerId), opts.includeHidden ? undefined : eq(products.active, true)))
      .orderBy(desc(sql`coalesce(${sold.sold}, 0)`), desc(products.createdAt));
    return rows;
  }

  /** Order counts and money for each shop (all shops when `sellerId` is not given). */
  async stats(sellerId?: string): Promise<Map<string, Omit<ShopStats, 'products' | 'liveProducts' | 'sold'>>> {
    const byShop = sellerId ? eq(orders.sellerId, sellerId) : undefined;
    const [statusRows, moneyRows, commissionRows] = await Promise.all([
      this.db.select({ sellerId: orders.sellerId, status: orders.status, n: count() }).from(orders).where(byShop).groupBy(orders.sellerId, orders.status),
      this.db
        .select({ sellerId: orders.sellerId, sales: sql<number>`coalesce(sum(${orders.total}), 0)`.mapWith(Number), platformFees: fees })
        .from(orders)
        .where(and(byShop, ne(orders.status, 'CANCELLED')))
        .groupBy(orders.sellerId),
      this.db
        .select({ sellerId: commissions.sellerId, amount: sql<number>`coalesce(sum(${commissions.amount}), 0)`.mapWith(Number) })
        .from(commissions)
        .where(and(sellerId ? eq(commissions.sellerId, sellerId) : undefined, ne(commissions.status, 'REJECTED')))
        .groupBy(commissions.sellerId),
    ]);
    const map = new Map<string, Omit<ShopStats, 'products' | 'liveProducts' | 'sold'>>();
    const entry = (id: string) => {
      if (!map.has(id)) {
        map.set(id, { orders: Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>, sales: 0, platformFees: 0, affiliateCommission: 0 });
      }
      return map.get(id)!;
    };
    for (const r of statusRows) entry(r.sellerId).orders[r.status] = r.n;
    for (const r of moneyRows) Object.assign(entry(r.sellerId), { sales: r.sales, platformFees: r.platformFees });
    for (const r of commissionRows) entry(r.sellerId).affiliateCommission = r.amount;
    return map;
  }

  /** Product counts and units sold for each shop. */
  async productCounts(): Promise<Map<string, { products: number; liveProducts: number; sold: number }>> {
    const [productRows, soldRows] = await Promise.all([
      this.db
        .select({ sellerId: products.sellerId, products: count(), liveProducts: sql<number>`count(*) filter (where ${products.active})`.mapWith(Number) })
        .from(products)
        .groupBy(products.sellerId),
      this.db
        .select({ sellerId: orders.sellerId, sold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`.mapWith(Number) })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .where(ne(orders.status, 'CANCELLED'))
        .groupBy(orders.sellerId),
    ]);
    const map = new Map<string, { products: number; liveProducts: number; sold: number }>();
    for (const r of productRows) map.set(r.sellerId, { products: r.products, liveProducts: r.liveProducts, sold: 0 });
    for (const r of soldRows) map.set(r.sellerId, { ...(map.get(r.sellerId) ?? { products: 0, liveProducts: 0 }), sold: r.sold });
    return map;
  }
}
