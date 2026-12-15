import { RuleViolation } from '../../common/exceptions/domain.exception';
import type { Campaign, CampaignDraft } from './entities/campaign.entity';
import { campaignStatus, endCampaign, validateCampaign } from './campaigns.rules';

const now = new Date('2026-12-01T00:00:00Z');
const day = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);
const own = new Map([
  ['p1', 'Power Bank'],
  ['p2', 'Earbuds'],
]);
const draft: CampaignDraft = { name: ' Year-end Sale ', startsAt: now, endsAt: day(10), products: [{ productId: 'p1', rateBps: 1200 }] };
const campaign = (over: Partial<Campaign>): Campaign => ({
  id: 'c1', sellerId: 's1', name: 'Payday', startsAt: day(-5), endsAt: day(5), createdAt: now, updatedAt: now, products: [{ productId: 'p1', rateBps: 800 }], ...over,
});
const check = (d: Partial<CampaignDraft>, others: Campaign[] = []) => () => validateCampaign({ draft: { ...draft, ...d }, ownProducts: own, others, now });

describe('validateCampaign', () => {
  it('accepts a valid campaign and trims the name', () => {
    expect(check({})().name).toBe('Year-end Sale');
  });

  it.each([
    ['a blank name', { name: '  ' }, 'invalid_campaign'],
    ['an end before the start', { endsAt: day(-1), startsAt: now }, 'invalid_campaign_dates'],
    ['an end in the past', { startsAt: day(-3), endsAt: day(-1) }, 'invalid_campaign_dates'],
    ['no products', { products: [] }, 'invalid_campaign'],
    ['a product twice', { products: [{ productId: 'p1', rateBps: 500 }, { productId: 'p1', rateBps: 600 }] }, 'invalid_campaign'],
    ['another shop’s product', { products: [{ productId: 'other', rateBps: 500 }] }, 'not_your_product'],
    ['a rate under 1%', { products: [{ productId: 'p1', rateBps: 50 }] }, 'invalid_rate'],
    ['a rate over 50%', { products: [{ productId: 'p1', rateBps: 5_100 }] }, 'invalid_rate'],
  ])('rejects %s', (_label, d, code) => {
    expect(check(d)).toThrow(expect.objectContaining({ code }));
  });

  it('rejects a product that is in another campaign at the same time', () => {
    expect(check({}, [campaign({})])).toThrow(RuleViolation);
    expect(check({}, [campaign({})])).toThrow('"Power Bank" is already in "Payday"');
  });

  it('allows the same product in campaigns that do not overlap, and other products at the same time', () => {
    expect(check({}, [campaign({ startsAt: day(-10), endsAt: now })])).not.toThrow(); // ended exactly when this one starts
    expect(check({}, [campaign({ products: [{ productId: 'p2', rateBps: 800 }] })])).not.toThrow();
  });
});

describe('campaignStatus and endCampaign', () => {
  it('is scheduled, running, then ended', () => {
    const c = campaign({ startsAt: day(1), endsAt: day(3) });
    expect([day(0), day(1), day(2), day(3)].map((t) => campaignStatus(c, t))).toEqual(['SCHEDULED', 'RUNNING', 'RUNNING', 'ENDED']);
  });

  it('ends a running campaign now and calls off a scheduled one', () => {
    expect(campaignStatus(endCampaign(campaign({}), now), now)).toBe('ENDED');
    const called = endCampaign(campaign({ startsAt: day(2), endsAt: day(4) }), now);
    expect([called.startsAt, called.endsAt]).toEqual([now, now]);
  });

  it('cannot change a campaign that has ended', () => {
    expect(() => endCampaign(campaign({ endsAt: day(-1) }), now)).toThrow(expect.objectContaining({ code: 'campaign_ended' }));
  });
});
