import { Injectable } from '@nestjs/common';
import type { FeeSettings } from './entities/fee-settings.entity';
import { FeeSettingsRepository } from './fee-settings.repository';
import { assertFeeSettings } from './fees.rules';

/** Per-order fees (transaction fee, flat order fee, VAT), set by admin. Orders keep the values in force at checkout. */
@Injectable()
export class FeeSettingsService {
  constructor(private readonly settings: FeeSettingsRepository) {}

  get() {
    return this.settings.get();
  }

  async save(adminId: string, s: FeeSettings) {
    assertFeeSettings(s);
    await this.settings.save(s, adminId);
    return this.settings.get();
  }
}
