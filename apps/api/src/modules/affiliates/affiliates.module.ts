import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module';
import { AdminAffiliatesController } from './admin-affiliates.controller';
import { AffiliateLinksRepository } from './affiliate-links.repository';
import { AffiliatesController } from './affiliates.controller';
import { AffiliatesRepository } from './affiliates.repository';
import { AffiliatesService } from './affiliates.service';

@Module({
  imports: [ProductsModule],
  controllers: [AffiliatesController, AdminAffiliatesController],
  providers: [AffiliatesService, AffiliatesRepository, AffiliateLinksRepository],
  exports: [AffiliatesService],
})
export class AffiliatesModule {}
