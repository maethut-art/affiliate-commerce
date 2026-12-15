import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { gpRates, type GpRateTable } from './entities/gp-rate.entity';

const CATEGORY_PREFIX = 'category:';

@Injectable()
export class GpRatesRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async getTable(): Promise<GpRateTable> {
    const rows = await this.db.select().from(gpRates);
    const table: GpRateTable = { defaultBps: 0, byCategory: {} };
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
    if (bps === null) await this.db.delete(gpRates).where(eq(gpRates.key, key));
    else await this.upsert(key, bps, adminId);
  }

  private async upsert(key: string, bps: number, adminId: string) {
    const now = new Date();
    await this.db
      .insert(gpRates)
      .values({ key, bps, updatedBy: adminId, updatedAt: now })
      .onConflictDoUpdate({ target: gpRates.key, set: { bps, updatedBy: adminId, updatedAt: now } });
  }
}
