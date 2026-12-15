import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { AdminFeeSettingsController } from './admin-fee-settings.controller';
import { AdminGpRatesController } from './admin-gp-rates.controller';
import { FeeSettingsRepository } from './fee-settings.repository';
import { FeeSettingsService } from './fee-settings.service';
import { GpRatesRepository } from './gp-rates.repository';
import { GpRatesService } from './gp-rates.service';

/** Platform fees on every sale, set by admin: GP per category, plus a transaction fee, a flat order fee and VAT. */
@Module({
  imports: [CategoriesModule],
  controllers: [AdminGpRatesController, AdminFeeSettingsController],
  providers: [GpRatesService, GpRatesRepository, FeeSettingsService, FeeSettingsRepository],
  exports: [GpRatesService, FeeSettingsService],
})
export class FeesModule {}
