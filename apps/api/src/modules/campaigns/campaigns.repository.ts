import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, inArray, lte } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { products } from '../products/entities/product.entity';
import { users } from '../users/entities/user.entity';
import { affiliateCampaignProducts, affiliateCampaigns, type Campaign, type CampaignProduct } from './entities/campaign.entity';

export type CampaignProductView = CampaignProduct & { productName: string; productPrice: number };
export type CampaignRow = typeof affiliateCampaigns.$inferSelect & { products: CampaignProductView[] };

/** A product affiliates earn on right now. */
export interface CampaignOffer {
  productId: string;
  rateBps: number;
  campaignId: string;
  campaignName: string;
  sellerName: string;
  endsAt: Date;
}

@Injectable()
export class CampaignsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async listBySeller(sellerId: string): Promise<CampaignRow[]> {
    const rows = await this.db.select().from(affiliateCampaigns).where(eq(affiliateCampaigns.sellerId, sellerId)).orderBy(desc(affiliateCampaigns.startsAt));
    return this.withProducts(rows);
  }

  async findById(id: string): Promise<CampaignRow | null> {
    const rows = await this.db.select().from(affiliateCampaigns).where(eq(affiliateCampaigns.id, id)).limit(1);
    return (await this.withProducts(rows))[0] ?? null;
  }

  async insert(c: Campaign): Promise<void> {
    await this.db.transaction(async (tx) => {
      const { products: list, ...row } = c;
      await tx.insert(affiliateCampaigns).values(row);
      await tx.insert(affiliateCampaignProducts).values(list.map((p) => ({ ...p, campaignId: c.id })));
    });
  }

  /** Replaces the campaign's fields and its whole product list. */
  async replace(c: Campaign): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(affiliateCampaigns)
        .set({ name: c.name, startsAt: c.startsAt, endsAt: c.endsAt, updatedAt: c.updatedAt })
        .where(eq(affiliateCampaigns.id, c.id));
      await tx.delete(affiliateCampaignProducts).where(eq(affiliateCampaignProducts.campaignId, c.id));
      await tx.insert(affiliateCampaignProducts).values(c.products.map((p) => ({ productId: p.productId, rateBps: p.rateBps, campaignId: c.id })));
    });
  }

  async setPeriod(c: Pick<Campaign, 'id' | 'startsAt' | 'endsAt' | 'updatedAt'>): Promise<void> {
    await this.db.update(affiliateCampaigns).set({ startsAt: c.startsAt, endsAt: c.endsAt, updatedAt: c.updatedAt }).where(eq(affiliateCampaigns.id, c.id));
  }

  /** Commission rates in effect at `at` for these products. */
  ratesAt(productIds: string[], at: Date) {
    if (productIds.length === 0) return Promise.resolve([]);
    return this.db
      .select({ productId: affiliateCampaignProducts.productId, rateBps: affiliateCampaignProducts.rateBps, campaignId: affiliateCampaigns.id })
      .from(affiliateCampaignProducts)
      .innerJoin(affiliateCampaigns, eq(affiliateCampaigns.id, affiliateCampaignProducts.campaignId))
      .where(and(inArray(affiliateCampaignProducts.productId, productIds), lte(affiliateCampaigns.startsAt, at), gt(affiliateCampaigns.endsAt, at)));
  }

  /** Products on sale that are in a running campaign, highest commission first. */
  offers(now: Date): Promise<CampaignOffer[]> {
    return this.db
      .select({
        productId: affiliateCampaignProducts.productId,
        rateBps: affiliateCampaignProducts.rateBps,
        campaignId: affiliateCampaigns.id,
        campaignName: affiliateCampaigns.name,
        sellerName: users.name,
        endsAt: affiliateCampaigns.endsAt,
      })
      .from(affiliateCampaignProducts)
      .innerJoin(affiliateCampaigns, eq(affiliateCampaigns.id, affiliateCampaignProducts.campaignId))
      .innerJoin(products, eq(products.id, affiliateCampaignProducts.productId))
      .innerJoin(users, eq(users.id, affiliateCampaigns.sellerId))
      .where(and(lte(affiliateCampaigns.startsAt, now), gt(affiliateCampaigns.endsAt, now), eq(products.active, true)))
      .orderBy(desc(affiliateCampaignProducts.rateBps))
      .limit(200);
  }

  private async withProducts(rows: (typeof affiliateCampaigns.$inferSelect)[]): Promise<CampaignRow[]> {
    if (rows.length === 0) return [];
    const items = await this.db
      .select({
        campaignId: affiliateCampaignProducts.campaignId,
        productId: affiliateCampaignProducts.productId,
        rateBps: affiliateCampaignProducts.rateBps,
        productName: products.name,
        productPrice: products.price,
      })
      .from(affiliateCampaignProducts)
      .innerJoin(products, eq(products.id, affiliateCampaignProducts.productId))
      .where(inArray(affiliateCampaignProducts.campaignId, rows.map((r) => r.id)))
      .orderBy(desc(affiliateCampaignProducts.rateBps));
    return rows.map((r) => ({ ...r, products: items.filter((i) => i.campaignId === r.id).map(({ campaignId: _c, ...p }) => p) }));
  }
}
