/**
 * Pure commission rules: no I/O, no framework. Unit-tested in commissions.rules.spec.ts.
 */
import { RuleViolation } from '../../common/exceptions/domain.exception';
import { applyRate } from '../../common/utils/money';
import { canEarnCommission } from '../affiliates/affiliates.rules';
import type { AffiliateLink } from '../affiliates/entities/affiliate-link.entity';
import type { AffiliateProfile } from '../affiliates/entities/affiliate.entity';
import type { Commission, CommissionItem, OrderStatusMirror } from './entities/commission.entity';

export type CommissionDecision = 'APPROVE' | 'REJECT';

/** Commission rate per product id, from the seller's campaign running when the order was placed. */
export type CampaignRates = Map<string, { rateBps: number; campaignId: string }>;

/** One commission item per order line whose product is in a running campaign; other lines earn nothing. */
export function calculateItems(
  lines: Array<{ productId: string; productName: string; categoryId: string; unitPrice: number; quantity: number }>,
  rates: CampaignRates,
): CommissionItem[] {
  return lines.flatMap((l) => {
    const rate = rates.get(l.productId);
    if (!rate) return [];
    const baseAmount = l.unitPrice * l.quantity;
    return [{
      productId: l.productId,
      productName: l.productName,
      categoryId: l.categoryId,
      baseAmount,
      rateBps: rate.rateBps,
      amount: applyRate(baseAmount, rate.rateBps),
      campaignId: rate.campaignId,
    }];
  });
}

export type AttributionResult =
  | { attributed: true; link: AffiliateLink; affiliate: AffiliateProfile }
  | { attributed: false; reason: 'no_ref' | 'unknown_link' | 'affiliate_not_active' | 'self_referral' };

/** Decides whether an order earns a commission for the affiliate behind `refCode`. */
export function decideAttribution(params: {
  refCode: string | null;
  link: AffiliateLink | null;
  affiliate: AffiliateProfile | null;
  buyerId: string;
  sellerId: string;
}): AttributionResult {
  const { refCode, link, affiliate, buyerId, sellerId } = params;
  if (!refCode) return { attributed: false, reason: 'no_ref' };
  if (!link) return { attributed: false, reason: 'unknown_link' };
  if (!affiliate || !canEarnCommission(affiliate)) return { attributed: false, reason: 'affiliate_not_active' };
  // Affiliates must not earn on their own purchases, or on orders of their own shop.
  if (affiliate.userId === buyerId || affiliate.userId === sellerId) return { attributed: false, reason: 'self_referral' };
  return { attributed: true, link, affiliate };
}

export function createCommission(params: {
  id: string;
  orderId: string;
  orderTotal: number;
  buyerId: string;
  sellerId: string;
  link: AffiliateLink;
  items: CommissionItem[];
  now: Date;
}): Commission {
  const { id, orderId, orderTotal, buyerId, sellerId, link, items, now } = params;
  return {
    id,
    orderId,
    affiliateUserId: link.affiliateUserId,
    linkId: link.id,
    buyerId,
    sellerId,
    orderStatus: 'PAID',
    orderTotal,
    amount: items.reduce((s, i) => s + i.amount, 0),
    status: 'PENDING',
    items,
    reviewNote: null,
    reviewedBy: null,
    reviewedAt: null,
    payoutId: null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Admin review. A commission can only be approved once the order is COMPLETED
 * (buyer confirmed receipt), so refunds/cancellations can't slip through.
 */
export function reviewCommission(
  c: Commission,
  decision: CommissionDecision,
  adminId: string,
  note: string | null,
  now: Date,
): Commission {
  if (c.status !== 'PENDING') {
    throw new RuleViolation(`Commission is already ${c.status}`, 'invalid_transition');
  }
  const trimmed = note?.trim() || null;
  if (decision === 'APPROVE') {
    if (c.orderStatus !== 'COMPLETED') {
      throw new RuleViolation(`Order is ${c.orderStatus}; approve only after it is COMPLETED`, 'order_not_completed');
    }
    return { ...c, status: 'APPROVED', reviewNote: trimmed, reviewedBy: adminId, reviewedAt: now, updatedAt: now };
  }
  if (!trimmed) throw new RuleViolation('A reason is required to reject', 'note_required');
  return { ...c, status: 'REJECTED', reviewNote: trimmed, reviewedBy: adminId, reviewedAt: now, updatedAt: now };
}

/** Mirrors the order status; a cancelled order voids any unpaid commission automatically. */
export function applyOrderStatus(c: Commission, status: OrderStatusMirror, now: Date): Commission {
  const next = { ...c, orderStatus: status, updatedAt: now };
  if (status === 'CANCELLED' && (c.status === 'PENDING' || c.status === 'APPROVED')) {
    return { ...next, status: 'REJECTED', reviewNote: 'Order cancelled', reviewedBy: null, reviewedAt: now };
  }
  return next;
}

export function assertPayable(c: Commission): void {
  if (c.status !== 'APPROVED') throw new RuleViolation(`Commission ${c.id} is ${c.status}, not APPROVED`, 'not_payable');
}

