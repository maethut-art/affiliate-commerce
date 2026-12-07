import { RuleViolation } from '../exceptions/domain.exception';

/**
 * Money is always an integer number of satang (1 THB = 100 satang) to avoid float rounding.
 * Commission rates are basis points (bps): 100 bps = 1%, 10_000 bps = 100%.
 */
export const BPS_DENOMINATOR = 10_000;
export const MAX_COMMISSION_BPS = 5_000; // platform never pays more than 50%

export function assertSatang(amount: number, field = 'amount'): void {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RuleViolation(`${field} must be a non-negative integer (satang)`, 'invalid_amount');
  }
}

export function assertBps(bps: number): void {
  if (!Number.isInteger(bps) || bps < 0 || bps > MAX_COMMISSION_BPS) {
    throw new RuleViolation(`rate must be an integer between 0 and ${MAX_COMMISSION_BPS} bps`, 'invalid_rate');
  }
}

/** Rounds down: the platform never overpays a fraction of a satang. */
export function applyRate(amountSatang: number, bps: number): number {
  assertSatang(amountSatang);
  assertBps(bps);
  return Math.floor((amountSatang * bps) / BPS_DENOMINATOR);
}
