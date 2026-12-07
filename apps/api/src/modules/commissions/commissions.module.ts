import { Module } from '@nestjs/common';
import { AffiliatesModule } from '../affiliates/affiliates.module';
import { CategoriesModule } from '../categories/categories.module';
import { AdminCommissionRatesController } from './admin-commission-rates.controller';
import { AdminCommissionsController } from './admin-commissions.controller';
import { AdminPayoutsController } from './admin-payouts.controller';
import { CommissionRatesRepository } from './commission-rates.repository';
import { CommissionRatesService } from './commission-rates.service';
import { CommissionsRepository } from './commissions.repository';
import { CommissionsService } from './commissions.service';
import { MyCommissionsController } from './my-commissions.controller';
import { OrderEventsListener } from './order-events.listener';
import { PayoutsRepository } from './payouts.repository';
import { PayoutsService } from './payouts.service';

/** Commission transactions, payouts to affiliates, and commission rate settings. */
@Module({
  imports: [AffiliatesModule, CategoriesModule],
  controllers: [MyCommissionsController, AdminCommissionsController, AdminPayoutsController, AdminCommissionRatesController],
  providers: [
    CommissionsService,
    PayoutsService,
    CommissionRatesService,
    CommissionsRepository,
    PayoutsRepository,
    CommissionRatesRepository,
    OrderEventsListener,
  ],
})
export class CommissionsModule {}
