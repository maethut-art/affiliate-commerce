import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { affiliates } from '../../affiliates/entities/affiliate.entity';
import { users } from '../../users/entities/user.entity';

export const payouts = pgTable('payouts', {
  id: uuid('id').primaryKey(),
  affiliateUserId: uuid('affiliate_user_id')
    .notNull()
    .references(() => affiliates.userId),
  amount: integer('amount').notNull(),
  commissionCount: integer('commission_count').notNull(),
  /** bank transfer reference entered by admin */
  reference: text('reference').notNull(),
  paidBy: uuid('paid_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
});

export type Payout = typeof payouts.$inferSelect;
