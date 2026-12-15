import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { count, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { appConfig } from '../../config';
import { PasswordService } from '../../modules/auth/password.service';
import { affiliateLinks } from '../../modules/affiliates/entities/affiliate-link.entity';
import { affiliates } from '../../modules/affiliates/entities/affiliate.entity';
import { affiliateCampaignProducts, affiliateCampaigns } from '../../modules/campaigns/entities/campaign.entity';
import { categories } from '../../modules/categories/entities/category.entity';
import { DEFAULT_FEE_SETTINGS, FEE_SETTINGS_ID, feeSettings } from '../../modules/fees/entities/fee-settings.entity';
import { gpRates } from '../../modules/fees/entities/gp-rate.entity';
import { products } from '../../modules/products/entities/product.entity';
import { users } from '../../modules/users/entities/user.entity';
import { DRIZZLE, type Database } from '../database.constants';
import { PRODUCT_IMAGES, type ProductImageKey } from './product-images';

/** Seeds demo data into an empty database (disable with SEED_DEMO=false). */
@Injectable()
export class DemoSeed implements OnApplicationBootstrap {
  private readonly logger = new Logger('DemoSeed');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(appConfig.KEY) private readonly config: ConfigType<typeof appConfig>,
    private readonly passwords: PasswordService,
  ) {}

  async onApplicationBootstrap() {
    if (!this.config.seedDemo) return;
    const [{ n }] = await this.db.select({ n: count() }).from(users);
    if (n > 0) return;
    await this.seed();
  }

  /** Deletes ALL rows from every table, then seeds the demo data again. Used by `npm run db:reset`. */
  async resetAndSeed() {
    const { rows } = await this.db.execute<{ tablename: string }>(sql`select tablename from pg_tables where schemaname = 'public'`);
    if (rows.length > 0) {
      const tables = rows.map((r) => `"public"."${r.tablename.replaceAll('"', '""')}"`).join(', ');
      await this.db.execute(sql.raw(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE`));
    }
    this.logger.log(`Cleared ${rows.length} tables`);
    await this.seed();
  }

  private async seed() {
    const password = await this.passwords.hash('password123');
    const now = new Date();
    const u = (email: string, name: string, role: 'BUYER' | 'SELLER' | 'ADMIN') => ({ id: randomUUID(), email, name, role, passwordHash: password, createdAt: now });
    const admin = u('admin@demo.test', 'Platform Admin', 'ADMIN');
    const seller = u('seller@demo.test', 'Siam Goods Shop', 'SELLER');
    const seller2 = u('seller2@demo.test', 'Chiang Mai Craft', 'SELLER');
    const buyer = u('buyer@demo.test', 'Somchai Buyer', 'BUYER');
    const affiliate = u('affiliate@demo.test', 'Nok Reviews', 'BUYER');
    const pending = u('pending@demo.test', 'New Creator', 'BUYER');

    await this.db.transaction(async (tx) => {
      await tx.insert(users).values([admin, seller, seller2, buyer, affiliate, pending]);
      await tx.insert(categories).values([
        { id: 'fashion', name: 'Fashion' },
        { id: 'beauty', name: 'Beauty' },
        { id: 'electronics', name: 'Electronics' },
        { id: 'home', name: 'Home & Living' },
        { id: 'food', name: 'Food & Snacks' },
      ]);
      // Photos are stored in the database as base64 data URLs (see product-images.ts).
      const p = (sellerId: string, categoryId: string, name: string, priceThb: number, stock: number, description: string, image: ProductImageKey) => ({
        id: randomUUID(), sellerId, categoryId, name, description, price: priceThb * 100, stock, imageUrl: PRODUCT_IMAGES[image], active: true, createdAt: now,
      });
      const list = [
        p(seller.id, 'electronics', 'Wireless Earbuds Pro', 1290, 50, 'Bluetooth 5.3, 30h battery, ANC.', 'earbuds'),
        p(seller.id, 'electronics', 'Power Bank 20,000 mAh', 690, 80, 'USB-C PD 22.5W fast charging.', 'power-bank'),
        p(seller.id, 'beauty', 'Thai Herbal Face Serum', 450, 120, 'Turmeric & tamarind, 30 ml.', 'face-serum'),
        p(seller.id, 'beauty', 'Sunscreen SPF50 PA++++', 390, 200, 'Lightweight, no white cast.', 'sunscreen'),
        p(seller2.id, 'fashion', 'Hand-woven Cotton Shirt', 890, 25, 'Natural indigo dye from Chiang Mai.', 'cotton-shirt'),
        p(seller2.id, 'home', 'Celadon Ceramic Mug', 350, 40, 'Handmade celadon glaze, 300 ml.', 'celadon-mug'),
        p(seller2.id, 'food', 'Dried Mango Gift Box', 250, 100, 'Nam Dok Mai mango, no added sugar.', 'dried-mango'),
        p(seller2.id, 'home', 'Rattan Storage Basket', 590, 30, 'Woven rattan, 35 cm.', 'rattan-basket'),
      ];
      await tx.insert(products).values(list);
      // GP: the platform's commission fee on every sale, by category.
      await tx.insert(gpRates).values([
        { key: 'default', bps: 500, updatedBy: admin.id, updatedAt: now },
        { key: 'category:electronics', bps: 300, updatedBy: admin.id, updatedAt: now },
        { key: 'category:beauty', bps: 1000, updatedBy: admin.id, updatedAt: now },
      ]);
      // Per-order fees on top of GP: 3% transaction fee, ฿1 per order, 7% VAT on the platform's fees.
      await tx.insert(feeSettings).values({ id: FEE_SETTINGS_ID, ...DEFAULT_FEE_SETTINGS, updatedBy: admin.id, updatedAt: now }).onConflictDoNothing();
      // Affiliate campaigns: what each shop pays affiliates per product. Running ones started 45 days ago, so `npm run db:mock-orders` can backdate orders that earn commission. Sunscreen, mango and basket have none running.
      const days = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);
      const campaign = (sellerId: string, name: string, startsAt: Date, endsAt: Date, rates: [number, number][]) => ({
        row: { id: randomUUID(), sellerId, name, startsAt, endsAt, createdAt: now, updatedAt: now },
        rates: rates.map(([i, rateBps]) => ({ productId: list[i].id, rateBps })),
      });
      const campaigns = [
        campaign(seller.id, 'Year-end Sale', days(-45), days(90), [[0, 800], [1, 1000], [2, 1200]]),
        campaign(seller.id, 'Payday Sunscreen Deal', days(10), days(17), [[3, 1500]]),
        campaign(seller2.id, 'Handmade Week', days(-45), days(60), [[4, 1500], [5, 1000]]),
      ];
      await tx.insert(affiliateCampaigns).values(campaigns.map((c) => c.row));
      await tx.insert(affiliateCampaignProducts).values(campaigns.flatMap((c) => c.rates.map((r) => ({ ...r, campaignId: c.row.id }))));
      const profile = { channelType: 'TIKTOK' as const, audienceSize: 12000, bankName: 'Kasikornbank', appliedAt: now, updatedAt: now };
      await tx.insert(affiliates).values([
        { ...profile, userId: affiliate.id, status: 'APPROVED', displayName: 'Nok Reviews', channelUrl: 'https://www.tiktok.com/@nokreviews', bankAccountNo: '1234567890', bankAccountName: 'Nok Reviews', reviewedBy: admin.id, reviewedAt: now },
        { ...profile, userId: pending.id, status: 'PENDING', displayName: 'New Creator', channelUrl: 'https://www.youtube.com/@newcreator', bankAccountNo: '9876543210', bankAccountName: 'New Creator' },
      ]);
      await tx.insert(affiliateLinks).values({ id: randomUUID(), code: 'NOKDEMO1', affiliateUserId: affiliate.id, productId: list[0].id, createdAt: now });
    });
    this.logger.log('Seeded demo data. All demo accounts use password "password123".');
  }
}
