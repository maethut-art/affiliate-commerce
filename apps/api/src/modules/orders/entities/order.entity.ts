import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '../../users/entities/user.entity';

export const ORDER_STATUSES = ['PAID', 'SHIPPED', 'COMPLETED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey(),
    buyerId: uuid('buyer_id').notNull().references(() => users.id),
    sellerId: uuid('seller_id').notNull().references(() => users.id),
    status: text('status', { enum: ORDER_STATUSES }).notNull(),
    total: integer('total').notNull(),
    /**
     * Platform fees, fixed at checkout and kept from what the seller receives (all satang):
     * GP per item category, a transaction fee on the total, a flat order fee, and VAT on those three.
     */
    gpAmount: integer('gp_amount').notNull().default(0),
    paymentFeeBps: integer('payment_fee_bps').notNull().default(0),
    paymentFeeAmount: integer('payment_fee_amount').notNull().default(0),
    orderFeeAmount: integer('order_fee_amount').notNull().default(0),
    vatBps: integer('vat_bps').notNull().default(0),
    vatAmount: integer('vat_amount').notNull().default(0),
    /** affiliate link code captured at checkout, if any */
    refCode: text('ref_code'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('orders_buyer_idx').on(t.buyerId), index('orders_seller_idx').on(t.sellerId)],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull(),
    categoryId: text('category_id').notNull(),
    name: text('name').notNull(),
    /** satang, snapshot at checkout */
    unitPrice: integer('unit_price').notNull(),
    quantity: integer('quantity').notNull(),
    /** GP rate for this item's category at checkout */
    gpBps: integer('gp_bps').notNull().default(0),
  },
  (t) => [index('order_items_order_idx').on(t.orderId)],
);

export type OrderItem = Omit<typeof orderItems.$inferSelect, 'orderId'>;
export type Order = typeof orders.$inferSelect & { items: OrderItem[] };
