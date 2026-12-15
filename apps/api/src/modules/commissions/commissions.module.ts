import { Module } from '@nestjs/common';
import { AffiliatesModule } from '../affiliates/affiliates.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { AdminCommissionsController } from './admin-commissions.controller';
import { AdminPayoutsController } from './admin-payouts.controller';
import { CommissionsRepository } from './commissions.repository';
import { CommissionsService } from './commissions.service';
import { MyCommissionsController } from './my-commissions.controller';
import { OrderEventsListener } from './order-events.listener';
import { PayoutsRepository } from './payouts.repository';
import { PayoutsService } from './payouts.service';
import { SellerCommissionsController } from './seller-commissions.controller';

/** Commission transactions (at sellers' campaign rates) and payouts to affiliates. */
@Module({
  imports: [AffiliatesModule, CampaignsModule],
  controllers: [MyCommissionsController, AdminCommissionsController, AdminPayoutsController, SellerCommissionsController],
  providers: [
    CommissionsService,
    PayoutsService,
    CommissionsRepository,
    PayoutsRepository,
    OrderEventsListener,
  ],
})
export class CommissionsModule {}
