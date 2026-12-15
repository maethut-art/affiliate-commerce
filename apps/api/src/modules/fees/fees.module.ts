import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { AdminGpRatesController } from './admin-gp-rates.controller';
import { GpRatesRepository } from './gp-rates.repository';
import { GpRatesService } from './gp-rates.service';

/** Platform fees: the GP charged on every sale, set by admin per category. */
@Module({
  imports: [CategoriesModule],
  controllers: [AdminGpRatesController],
  providers: [GpRatesService, GpRatesRepository],
  exports: [GpRatesService],
})
export class FeesModule {}
