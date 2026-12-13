import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DemoSeed } from './database/seeds/demo.seed';

/**
 * `npm run db:reset`: clears every table in the configured database (DATABASE_URL or PGlite)
 * and loads the demo data again. Stop the API first when using PGlite.
 */
async function resetDb() {
  // SEED_DEMO=false stops the normal startup seed, so the data is only written once, below.
  process.env.SEED_DEMO = 'false';
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  try {
    await app.get(DemoSeed).resetAndSeed();
    Logger.log('Database reset and demo data seeded', 'ResetDb');
  } finally {
    await app.close();
  }
}

resetDb().catch((err) => {
  Logger.error(err instanceof Error ? err.stack : err, 'ResetDb');
  process.exit(1);
});
