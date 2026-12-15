import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { affiliateLinks } from '../../affiliates/entities/affiliate-link.entity';
import { affiliates } from '../../affiliates/entities/affiliate.entity';
import { users } from '../../users/entities/user.entity';
import { payouts } from './payout.entity';

export const COMMISSION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'PAID'] as const;
export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];
/** Mirror of the order status, kept in sync from order events. */
export const ORDER_STATUS_MIRROR = ['PAID', 'SHIPPED', 'COMPLETED', 'CANCELLED'] as const;
export type OrderStatusMirror = (typeof ORDER_STATUS_MIRROR)[number];

/** One commission transaction per attributed order. The seller pays it, at the rates of their running campaign. */
export const commissions = pgTable(
  'commissions',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id').notNull().unique(),
    affiliateUserId: uuid('affiliate_user_id')
      .notNull()
      .references(() => affiliates.userId),
    linkId: uuid('link_id')
      .notNull()
      .references(() => affiliateLinks.id),
    buyerId: uuid('buyer_id').notNull(),
    /** the shop that sold the order and pays this commission */
    sellerId: uuid('seller_id').notNull(),
    orderStatus: text('order_status', { enum: ORDER_STATUS_MIRROR }).notNull(),
    orderTotal: integer('order_total').notNull(),
    amount: integer('amount').notNull(),
    status: text('status', { enum: COMMISSION_STATUSES }).notNull(),
    reviewNote: text('review_note'),
    reviewedBy: uuid('reviewed_by').references(() => users.id),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    payoutId: uuid('payout_id').references(() => payouts.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('commissions_affiliate_status_idx').on(t.affiliateUserId, t.status),
    index('commissions_status_idx').on(t.status),
    index('commissions_seller_idx').on(t.sellerId),
  ],
);

export const commissionItems = pgTable(
  'commission_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    commissionId: uuid('commission_id')
      .notNull()
      .references(() => commissions.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull(),
    productName: text('product_name').notNull(),
    categoryId: text('category_id').notNull(),
    /** unitPrice x quantity, satang */
    baseAmount: integer('base_amount').notNull(),
    /** seller campaign rate at the time of the order */
    rateBps: integer('rate_bps').notNull(),
    amount: integer('amount').notNull(),
    /** the seller campaign the rate came from (null for orders before campaigns existed) */
    campaignId: uuid('campaign_id'),
  },
  (t) => [index('commission_items_commission_idx').on(t.commissionId)],
);

export type CommissionItem = Omit<typeof commissionItems.$inferSelect, 'id' | 'commissionId'>;
export type Commission = typeof commissions.$inferSelect & { items: CommissionItem[] };
