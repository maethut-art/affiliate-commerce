import { index, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { affiliates } from './affiliate.entity';

export const affiliateLinks = pgTable(
  'affiliate_links',
  {
    id: uuid('id').primaryKey(),
    /** short public code used as ?ref=CODE */
    code: text('code').notNull().unique(),
    affiliateUserId: uuid('affiliate_user_id')
      .notNull()
      .references(() => affiliates.userId),
    productId: uuid('product_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [unique('affiliate_links_affiliate_product_uq').on(t.affiliateUserId, t.productId)],
);

export const affiliateClicks = pgTable(
  'affiliate_clicks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    linkId: uuid('link_id')
      .notNull()
      .references(() => affiliateLinks.id),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('affiliate_clicks_link_idx').on(t.linkId)],
);

export type AffiliateLink = typeof affiliateLinks.$inferSelect;
