import { Module } from '@nestjs/common';
import { AuthModule } from '../../modules/auth/auth.module';
import { DemoSeed } from './demo.seed';

/** Demo data for development (SEED_DEMO=false to skip). Never imported by a feature module. */
@Module({
  imports: [AuthModule],
  providers: [DemoSeed],
})
export class SeedModule {}
