import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module';
import { CampaignOffersController } from './campaign-offers.controller';
import { CampaignsRepository } from './campaigns.repository';
import { CampaignsService } from './campaigns.service';
import { SellerCampaignsController } from './seller-campaigns.controller';

/** Sellers' affiliate campaigns: the commission rate each product pays affiliates, and when. */
@Module({
  imports: [ProductsModule],
  controllers: [SellerCampaignsController, CampaignOffersController],
  providers: [CampaignsService, CampaignsRepository],
  exports: [CampaignsService],
})
export class CampaignsModule {}
