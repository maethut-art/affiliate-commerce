/**
 * Pure campaign rules: no I/O, no framework. Unit-tested in campaigns.rules.spec.ts.
 */
import { RuleViolation } from '../../common/exceptions/domain.exception';
import type { Campaign, CampaignDraft, CampaignStatus } from './entities/campaign.entity';

export const MIN_CAMPAIGN_RATE_BPS = 100; // 1%
export const MAX_CAMPAIGN_RATE_BPS = 5_000; // 50%
export const MAX_CAMPAIGN_PRODUCTS = 100;
export const MAX_CAMPAIGN_NAME = 80;
const MAX_CAMPAIGN_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

export function campaignStatus(c: Pick<Campaign, 'startsAt' | 'endsAt'>, now: Date): CampaignStatus {
  if (now < c.startsAt) return 'SCHEDULED';
  if (now >= c.endsAt) return 'ENDED';
  return 'RUNNING';
}

const overlaps = (a: Pick<Campaign, 'startsAt' | 'endsAt'>, b: Pick<Campaign, 'startsAt' | 'endsAt'>) => a.startsAt < b.endsAt && b.startsAt < a.endsAt;

/**
 * Checks a new or edited campaign. `ownProducts` = the seller's products by id (name for messages);
 * `others` = the seller's other campaigns, so a product is never in two campaigns at the same time.
 * Returns the draft with a trimmed name.
 */
export function validateCampaign(params: {
  draft: CampaignDraft;
  ownProducts: Map<string, string>;
  others: Campaign[];
  now: Date;
}): CampaignDraft {
  const { draft, ownProducts, others, now } = params;
  const name = draft.name.trim();
  if (!name) throw new RuleViolation('Enter a campaign name', 'invalid_campaign');
  if (name.length > MAX_CAMPAIGN_NAME) throw new RuleViolation(`Name must be ${MAX_CAMPAIGN_NAME} characters or fewer`, 'invalid_campaign');
  if (draft.endsAt <= draft.startsAt) throw new RuleViolation('The end must be after the start', 'invalid_campaign_dates');
  if (draft.endsAt <= now) throw new RuleViolation('The end must be in the future', 'invalid_campaign_dates');
  if (draft.endsAt.getTime() - draft.startsAt.getTime() > MAX_CAMPAIGN_DAYS * DAY_MS) {
    throw new RuleViolation('A campaign can run for at most a year', 'invalid_campaign_dates');
  }
  if (draft.products.length === 0) throw new RuleViolation('Add at least one product', 'invalid_campaign');
  if (draft.products.length > MAX_CAMPAIGN_PRODUCTS) throw new RuleViolation(`A campaign can have at most ${MAX_CAMPAIGN_PRODUCTS} products`, 'invalid_campaign');

  const seen = new Set<string>();
  for (const p of draft.products) {
    if (seen.has(p.productId)) throw new RuleViolation('Each product can be added only once', 'invalid_campaign');
    seen.add(p.productId);
    if (!ownProducts.has(p.productId)) throw new RuleViolation('You can only add products from your own shop', 'not_your_product');
    if (!Number.isInteger(p.rateBps) || p.rateBps < MIN_CAMPAIGN_RATE_BPS || p.rateBps > MAX_CAMPAIGN_RATE_BPS) {
      throw new RuleViolation(`Commission must be between ${MIN_CAMPAIGN_RATE_BPS / 100}% and ${MAX_CAMPAIGN_RATE_BPS / 100}%`, 'invalid_rate');
    }
  }

  for (const other of others) {
    if (!overlaps(draft, other)) continue;
    const clash = other.products.find((p) => seen.has(p.productId));
    if (clash) {
      throw new RuleViolation(
        `"${ownProducts.get(clash.productId)}" is already in "${other.name}" for some of these dates`,
        'product_in_other_campaign',
      );
    }
  }
  return { ...draft, name };
}

/** Only campaigns that haven't ended can be changed. */
export function assertEditable(c: Campaign, now: Date): void {
  if (campaignStatus(c, now) === 'ENDED') throw new RuleViolation('This campaign has ended and can no longer be changed', 'campaign_ended');
}

/** Ends a running campaign now, or calls off a scheduled one before it starts. */
export function endCampaign(c: Campaign, now: Date): Campaign {
  assertEditable(c, now);
  return { ...c, startsAt: c.startsAt < now ? c.startsAt : now, endsAt: now, updatedAt: now };
}
