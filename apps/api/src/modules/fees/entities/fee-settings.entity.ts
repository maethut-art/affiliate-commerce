import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '../../users/entities/user.entity';

/**
 * Per-order platform fees on top of the category GP, Shopee-style. One row, id = 'current'.
 * The seller receives: total − GP − transaction fee − order fee − VAT on those fees − affiliate commission.
 */
export const feeSettings = pgTable('fee_settings', {
  id: text('id').primaryKey(),
  /** % of the order total the buyer pays (Shopee: payment transaction fee) */
  paymentFeeBps: integer('payment_fee_bps').notNull(),
  /** flat satang per order (Shopee: platform infrastructure fee) */
  orderFee: integer('order_fee').notNull(),
  /** VAT charged on the platform's fees (GP + transaction fee + order fee) */
  vatBps: integer('vat_bps').notNull(),
  updatedBy: uuid('updated_by').references(() => users.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export interface FeeSettings {
  paymentFeeBps: number;
  orderFee: number;
  vatBps: number;
}

export const FEE_SETTINGS_ID = 'current';
/** Used until an admin saves settings (and seeded): 3% transaction fee, ฿1 per order, 7% VAT. */
export const DEFAULT_FEE_SETTINGS: FeeSettings = { paymentFeeBps: 300, orderFee: 100, vatBps: 700 };
