import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { commissions } from '../commissions/entities/commission.entity';
import { products } from '../products/entities/product.entity';
import { affiliateClicks, type AffiliateLink, affiliateLinks } from './entities/affiliate-link.entity';

export type LinkWithStats = AffiliateLink & { productName: string; productPrice: number; clicks: number; orders: number; earned: number };

@Injectable()
export class AffiliateLinksRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async findByCode(code: string): Promise<AffiliateLink | null> {
    const [row] = await this.db.select().from(affiliateLinks).where(eq(affiliateLinks.code, code)).limit(1);
    return row ?? null;
  }

  async findByAffiliateAndProduct(affiliateUserId: string, productId: string): Promise<AffiliateLink | null> {
    const [row] = await this.db
      .select()
      .from(affiliateLinks)
      .where(and(eq(affiliateLinks.affiliateUserId, affiliateUserId), eq(affiliateLinks.productId, productId)))
      .limit(1);
    return row ?? null;
  }

  /** Returns false if the code is already taken (caller retries with a new code). */
  async create(link: AffiliateLink): Promise<boolean> {
    const rows = await this.db.insert(affiliateLinks).values(link).onConflictDoNothing().returning({ id: affiliateLinks.id });
    return rows.length > 0;
  }

  async listWithStats(affiliateUserId: string): Promise<LinkWithStats[]> {
    const clicks = this.db
      .select({ linkId: affiliateClicks.linkId, n: count().as('clicks') })
      .from(affiliateClicks)
      .groupBy(affiliateClicks.linkId)
      .as('c');
    const orders = this.db
      .select({
        linkId: commissions.linkId,
        n: count().as('orders'),
        earned: sql<number>`sum(case when ${commissions.status} <> 'REJECTED' then ${commissions.amount} else 0 end)`.as('earned'),
      })
      .from(commissions)
      .groupBy(commissions.linkId)
      .as('o');
    const rows = await this.db
      .select({
        link: affiliateLinks,
        productName: products.name,
        productPrice: products.price,
        clicks: sql<number>`coalesce(${clicks.n}, 0)`.mapWith(Number),
        orders: sql<number>`coalesce(${orders.n}, 0)`.mapWith(Number),
        earned: sql<number>`coalesce(${orders.earned}, 0)`.mapWith(Number),
      })
      .from(affiliateLinks)
      .innerJoin(products, eq(products.id, affiliateLinks.productId))
      .leftJoin(clicks, eq(clicks.linkId, affiliateLinks.id))
      .leftJoin(orders, eq(orders.linkId, affiliateLinks.id))
      .where(eq(affiliateLinks.affiliateUserId, affiliateUserId))
      .orderBy(desc(affiliateLinks.createdAt));
    return rows.map(({ link, ...rest }) => ({ ...link, ...rest }));
  }

  async recordClick(linkId: string, at: Date, userAgent: string | null): Promise<void> {
    await this.db.insert(affiliateClicks).values({ linkId, createdAt: at, userAgent });
  }
}
