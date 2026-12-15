import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { DEFAULT_FEE_SETTINGS, FEE_SETTINGS_ID, type FeeSettings, feeSettings } from './entities/fee-settings.entity';

@Injectable()
export class FeeSettingsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async get(): Promise<FeeSettings> {
    const [row] = await this.db.select().from(feeSettings).where(eq(feeSettings.id, FEE_SETTINGS_ID)).limit(1);
    return row ? { paymentFeeBps: row.paymentFeeBps, orderFee: row.orderFee, vatBps: row.vatBps } : DEFAULT_FEE_SETTINGS;
  }

  async save(s: FeeSettings, adminId: string): Promise<void> {
    const values = { ...s, updatedBy: adminId, updatedAt: new Date() };
    await this.db
      .insert(feeSettings)
      .values({ id: FEE_SETTINGS_ID, ...values })
      .onConflictDoUpdate({ target: feeSettings.id, set: values });
  }
}
