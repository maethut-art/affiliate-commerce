import { Module } from '@nestjs/common';
import { FeesModule } from '../fees/fees.module';
import { ProductsModule } from '../products/products.module';
import { OrdersController } from './orders.controller';
import { OrdersRepository } from './orders.repository';
import { OrdersService } from './orders.service';
import { SellerOrdersController } from './seller-orders.controller';

@Module({
  imports: [ProductsModule, FeesModule],
  controllers: [OrdersController, SellerOrdersController],
  providers: [OrdersService, OrdersRepository],
})
export class OrdersModule {}
