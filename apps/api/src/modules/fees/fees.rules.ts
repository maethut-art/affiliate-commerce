/**
 * Pure GP rules: no I/O, no framework.
 */
import type { GpRateTable } from './entities/gp-rate.entity';

/** The category's GP rate, else the platform default. */
export function gpRateFor(table: GpRateTable, categoryId: string): number {
  return table.byCategory[categoryId] ?? table.defaultBps;
}
