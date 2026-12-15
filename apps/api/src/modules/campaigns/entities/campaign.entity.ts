import { index, integer, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { products } from '../../products/entities/product.entity';
import { users } from '../../users/entities/user.entity';

/**
 * A seller's affiliate campaign: while it runs, affiliates earn the rate set on each of its
 * products for orders they bring in. The seller pays this commission out of the sale.
 */
export const affiliateCampaigns = pgTable(
  'affiliate_campaigns',
  {
    id: uuid('id').primaryKey(),
    sellerId: uuid('seller_id')
      .notNull()
      .references(() => users.id),
    name: text('name').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    /** exclusive: the campaign is running while startsAt <= now < endsAt */
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('affiliate_campaigns_seller_idx').on(t.sellerId), index('affiliate_campaigns_period_idx').on(t.startsAt, t.endsAt)],
);

export const affiliateCampaignProducts = pgTable(
  'affiliate_campaign_products',
  {
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => affiliateCampaigns.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    /** commission the affiliate earns on this product, in basis points */
    rateBps: integer('rate_bps').notNull(),
  },
  (t) => [primaryKey({ columns: [t.campaignId, t.productId] }), index('affiliate_campaign_products_product_idx').on(t.productId)],
);

export const CAMPAIGN_STATUSES = ['SCHEDULED', 'RUNNING', 'ENDED'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export interface CampaignProduct {
  productId: string;
  rateBps: number;
}
export type Campaign = typeof affiliateCampaigns.$inferSelect & { products: CampaignProduct[] };
export type CampaignDraft = Pick<Campaign, 'name' | 'startsAt' | 'endsAt' | 'products'>;
