import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '../../users/entities/user.entity';

/** key = 'default' | 'category:<id>' */
export const commissionRates = pgTable('commission_rates', {
  key: text('key').primaryKey(),
  bps: integer('bps').notNull(),
  updatedBy: uuid('updated_by').references(() => users.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Platform-wide default plus optional per-category overrides, all set by admin. */
export interface RateTable {
  defaultBps: number;
  byCategory: Record<string, number>;
}
