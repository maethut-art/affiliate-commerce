import { Module } from '@nestjs/common';
import { AdminShopsController, ShopsController } from './shops.controller';
import { ShopsRepository } from './shops.repository';
import { ShopsService } from './shops.service';

/** Shop profiles: each seller's public page with what they sell, and shop figures for admins. */
@Module({
  controllers: [ShopsController, AdminShopsController],
  providers: [ShopsService, ShopsRepository],
})
export class ShopsModule {}
