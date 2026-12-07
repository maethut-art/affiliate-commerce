import { RuleViolation } from '../../common/exceptions/domain.exception';
import type { AffiliateProfile } from '../affiliates/entities/affiliate.entity';
import type { AffiliateLink } from '../affiliates/entities/affiliate-link.entity';
import type { Commission } from './entities/commission.entity';
import {
  applyOrderStatus,
  calculateItems,
  createCommission,
  decideAttribution,
  reviewCommission,
} from './commissions.rules';

const now = new Date('2026-01-01T00:00:00Z');
const link: AffiliateLink = { id: 'l1', code: 'ABC', affiliateUserId: 'aff', productId: 'p1', createdAt: now };
const approved = { userId: 'aff', status: 'APPROVED' } as AffiliateProfile;

describe('calculateItems', () => {
  it('uses the category override, else the default rate, and rounds down', () => {
    const items = calculateItems(
      [
        { productId: 'p1', productName: 'A', categoryId: 'beauty', unitPrice: 45_000, quantity: 2 },
        { productId: 'p2', productName: 'B', categoryId: 'home', unitPrice: 33_333, quantity: 1 },
      ],
      { defaultBps: 500, byCategory: { beauty: 1000 } },
    );
    expect(items.map((i) => [i.rateBps, i.amount])).toEqual([
      [1000, 9_000], // 10% of 900.00 THB
      [500, 1_666], // 5% of 333.33 THB = 16.6665 -> 16.66
    ]);
  });
});

describe('decideAttribution', () => {
  const base = { refCode: 'ABC', link, affiliate: approved, buyerId: 'buyer', sellerId: 'seller' };
  it('attributes an order from an approved affiliate', () => {
    expect(decideAttribution(base).attributed).toBe(true);
  });
  it.each([
    ['no_ref', { refCode: null }],
    ['unknown_link', { link: null }],
    ['affiliate_not_active', { affiliate: { ...approved, status: 'SUSPENDED' } as AffiliateProfile }],
    ['self_referral', { buyerId: 'aff' }],
    ['self_referral', { sellerId: 'aff' }],
  ])('rejects with %s', (reason, patch) => {
    expect(decideAttribution({ ...base, ...patch })).toEqual({ attributed: false, reason });
  });
});

describe('commission lifecycle', () => {
  const pending = (): Commission =>
    createCommission({
      id: 'c1',
      orderId: 'o1',
      orderTotal: 10_000,
      buyerId: 'buyer',
      link,
      items: [{ productId: 'p1', productName: 'A', categoryId: 'x', baseAmount: 10_000, rateBps: 500, amount: 500 }],
      now,
    });

  it('starts PENDING with the summed amount', () => {
    expect(pending()).toMatchObject({ status: 'PENDING', amount: 500, orderStatus: 'PAID' });
  });

  it('cannot be approved until the order is COMPLETED', () => {
    expect(() => reviewCommission(pending(), 'APPROVE', 'admin', null, now)).toThrow(RuleViolation);
    const done = applyOrderStatus(pending(), 'COMPLETED', now);
    expect(reviewCommission(done, 'APPROVE', 'admin', null, now)).toMatchObject({ status: 'APPROVED', reviewedBy: 'admin' });
  });

  it('requires a reason to reject', () => {
    expect(() => reviewCommission(pending(), 'REJECT', 'admin', '  ', now)).toThrow(/reason/);
    expect(reviewCommission(pending(), 'REJECT', 'admin', 'fraud', now).status).toBe('REJECTED');
  });

  it('is voided automatically when the order is cancelled', () => {
    expect(applyOrderStatus(pending(), 'CANCELLED', now)).toMatchObject({ status: 'REJECTED', reviewNote: 'Order cancelled' });
  });

  it('cannot be reviewed twice', () => {
    const rejected = reviewCommission(pending(), 'REJECT', 'admin', 'no', now);
    expect(() => reviewCommission(rejected, 'REJECT', 'admin', 'no', now)).toThrow(/already REJECTED/);
  });
});
