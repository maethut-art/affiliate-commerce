/**
 * Pure fee rules: no I/O, no framework. Unit-tested in fees.rules.spec.ts.
 */
import { RuleViolation } from '../../common/exceptions/domain.exception';
import { applyRate, assertBps, assertSatang } from '../../common/utils/money';
import type { FeeSettings } from './entities/fee-settings.entity';
import type { GpRateTable } from './entities/gp-rate.entity';

/** A flat per-order fee above ฿100 would be a typo. */
export const MAX_ORDER_FEE = 10_000;

/** The category's GP rate, else the platform default. */
export function gpRateFor(table: GpRateTable, categoryId: string): number {
  return table.byCategory[categoryId] ?? table.defaultBps;
}

export interface OrderFees {
  /** category GP on each item's price (Shopee: commission fee) */
  gpAmount: number;
  paymentFeeBps: number;
  /** transaction fee on the order total */
  paymentFeeAmount: number;
  orderFeeAmount: number;
  vatBps: number;
  /** VAT on GP + transaction fee + order fee */
  vatAmount: number;
}

/**
 * What the platform charges the seller for one order, Shopee-style. Each part is rounded down
 * to the satang, so a seller is never charged a fraction more than the rate.
 */
export function calculateFees(items: { lineTotal: number; gpBps: number }[], settings: FeeSettings): OrderFees {
  const total = items.reduce((s, i) => s + i.lineTotal, 0);
  const gpAmount = items.reduce((s, i) => s + applyRate(i.lineTotal, i.gpBps), 0);
  const paymentFeeAmount = applyRate(total, settings.paymentFeeBps);
  const orderFeeAmount = settings.orderFee;
  const vatAmount = applyRate(gpAmount + paymentFeeAmount + orderFeeAmount, settings.vatBps);
  return { gpAmount, paymentFeeBps: settings.paymentFeeBps, paymentFeeAmount, orderFeeAmount, vatBps: settings.vatBps, vatAmount };
}

/** All platform fees on an order, VAT included. */
export const totalFees = (f: Pick<OrderFees, 'gpAmount' | 'paymentFeeAmount' | 'orderFeeAmount' | 'vatAmount'>) =>
  f.gpAmount + f.paymentFeeAmount + f.orderFeeAmount + f.vatAmount;

export function assertFeeSettings(s: FeeSettings): void {
  assertBps(s.paymentFeeBps);
  assertBps(s.vatBps);
  assertSatang(s.orderFee, 'orderFee');
  if (s.orderFee > MAX_ORDER_FEE) throw new RuleViolation(`The fee per order must be at most ฿${MAX_ORDER_FEE / 100}`, 'invalid_amount');
}
