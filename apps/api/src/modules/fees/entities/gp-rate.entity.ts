import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '../../users/entities/user.entity';

/**
 * GP: the platform's fee on every sale, a share of each item's price kept from what the seller receives.
 * key = 'default' | 'category:<id>'
 */
export const gpRates = pgTable('gp_rates', {
  key: text('key').primaryKey(),
  bps: integer('bps').notNull(),
  updatedBy: uuid('updated_by').references(() => users.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Platform-wide default plus optional per-category overrides, all set by admin. */
export interface GpRateTable {
  defaultBps: number;
  byCategory: Record<string, number>;
}
