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
  it('uses each product’s campaign rate, rounds down, and skips products not in a campaign', () => {
    const items = calculateItems(
      [
        { productId: 'p1', productName: 'A', categoryId: 'beauty', unitPrice: 45_000, quantity: 2 },
        { productId: 'p2', productName: 'B', categoryId: 'home', unitPrice: 33_333, quantity: 1 },
        { productId: 'p3', productName: 'C', categoryId: 'home', unitPrice: 10_000, quantity: 1 },
      ],
      new Map([
        ['p1', { rateBps: 1000, campaignId: 'c1' }],
        ['p2', { rateBps: 500, campaignId: 'c1' }],
      ]),
    );
    expect(items.map((i) => [i.productId, i.rateBps, i.amount, i.campaignId])).toEqual([
      ['p1', 1000, 9_000, 'c1'], // 10% of 900.00 THB
      ['p2', 500, 1_666, 'c1'], // 5% of 333.33 THB = 16.6665 -> 16.66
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
      sellerId: 'seller',
      link,
      items: [{ productId: 'p1', productName: 'A', categoryId: 'x', baseAmount: 10_000, rateBps: 500, amount: 500, campaignId: 'c1' }],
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
