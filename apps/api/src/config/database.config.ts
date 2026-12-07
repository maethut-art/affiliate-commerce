import { join } from 'node:path';
import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  /** Set to use a PostgreSQL server; empty means embedded PGlite. */
  url: process.env.DATABASE_URL || undefined,
  /** PGlite data directory, or ':memory:' (used by the e2e tests). */
  pgliteDir: process.env.PGLITE_DIR ?? join(process.cwd(), '.pglite'),
}));
