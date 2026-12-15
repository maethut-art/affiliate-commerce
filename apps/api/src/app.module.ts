import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from './common/common.module';
import { appConfig, authConfig, databaseConfig, validateEnv } from './config';
import { DatabaseModule } from './database/database.module';
import { SeedModule } from './database/seeds/seed.module';
import { AffiliatesModule } from './modules/affiliates/affiliates.module';
import { AuthModule } from './modules/auth/auth.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { CommissionsModule } from './modules/commissions/commissions.module';
import { FeesModule } from './modules/fees/fees.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductsModule } from './modules/products/products.module';
import { ShopsModule } from './modules/shops/shops.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [appConfig, authConfig, databaseConfig],
      validate: validateEnv,
      // Tests configure the environment themselves; never let a developer's .env leak in.
      ignoreEnvFile: process.env.NODE_ENV === 'test',
    }),
    CommonModule,
    DatabaseModule,

    AuthModule,
    UsersModule,
    CategoriesModule,
    ProductsModule,
    FeesModule,
    OrdersModule,
    AffiliatesModule,
    CampaignsModule,
    CommissionsModule,
    ShopsModule,

    SeedModule,
  ],
})
export class AppModule {}
