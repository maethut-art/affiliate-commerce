import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { commissionRates, type RateTable } from './entities/commission-rate.entity';

const CATEGORY_PREFIX = 'category:';

@Injectable()
export class CommissionRatesRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async getTable(): Promise<RateTable> {
    const rows = await this.db.select().from(commissionRates);
    const table: RateTable = { defaultBps: 0, byCategory: {} };
    for (const r of rows) {
      if (r.key === 'default') table.defaultBps = r.bps;
      else if (r.key.startsWith(CATEGORY_PREFIX)) table.byCategory[r.key.slice(CATEGORY_PREFIX.length)] = r.bps;
    }
    return table;
  }

  setDefault(bps: number, adminId: string) {
    return this.upsert('default', bps, adminId);
  }

  /** bps = null removes the category override (falls back to default). */
  async setCategory(categoryId: string, bps: number | null, adminId: string) {
    const key = CATEGORY_PREFIX + categoryId;
    if (bps === null) await this.db.delete(commissionRates).where(eq(commissionRates.key, key));
    else await this.upsert(key, bps, adminId);
  }

  private async upsert(key: string, bps: number, adminId: string) {
    const now = new Date();
    await this.db
      .insert(commissionRates)
      .values({ key, bps, updatedBy: adminId, updatedAt: now })
      .onConflictDoUpdate({ target: commissionRates.key, set: { bps, updatedBy: adminId, updatedAt: now } });
  }
}
