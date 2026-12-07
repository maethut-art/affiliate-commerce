import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

/** Injection token for the Drizzle client: `@Inject(DRIZZLE) private readonly db: Database`. */
export const DRIZZLE = Symbol('DRIZZLE');

/**
 * Both drivers (node-postgres and PGlite) expose the same query API; we type against node-postgres.
 * Transaction callbacks receive the same type.
 */
export type Database = NodePgDatabase;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
