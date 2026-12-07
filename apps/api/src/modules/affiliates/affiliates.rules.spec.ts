import type { AffiliateApplication } from './entities/affiliate.entity';
import { applyAsAffiliate, reviewAffiliate } from './affiliates.rules';

const now = new Date();
const input: AffiliateApplication = {
  displayName: ' Nok ',
  channelType: 'TIKTOK',
  channelUrl: 'https://tiktok.com/@nok',
  audienceSize: 100,
  bankName: 'KBank',
  bankAccountNo: '1234567890',
  bankAccountName: 'Nok',
};

describe('affiliate registration and approval', () => {
  it('creates a PENDING application', () => {
    expect(applyAsAffiliate(null, 'u1', input, now)).toMatchObject({ status: 'PENDING', displayName: 'Nok' });
  });

  it('blocks a second application unless the first was rejected', () => {
    const p = applyAsAffiliate(null, 'u1', input, now);
    expect(() => applyAsAffiliate(p, 'u1', input, now)).toThrow(/already/);
    const rejected = reviewAffiliate(p, 'REJECT', 'admin', 'not enough followers', now);
    expect(applyAsAffiliate(rejected, 'u1', input, now).status).toBe('PENDING');
  });

  it('follows PENDING -> APPROVED -> SUSPENDED -> APPROVED', () => {
    let p = applyAsAffiliate(null, 'u1', input, now);
    p = reviewAffiliate(p, 'APPROVE', 'admin', null, now);
    expect(() => reviewAffiliate(p, 'APPROVE', 'admin', null, now)).toThrow(/APPROVED/);
    expect(() => reviewAffiliate(p, 'SUSPEND', 'admin', null, now)).toThrow(/reason/);
    p = reviewAffiliate(p, 'SUSPEND', 'admin', 'spam', now);
    expect(reviewAffiliate(p, 'REINSTATE', 'admin', null, now).status).toBe('APPROVED');
  });

  it('validates bank account digits', () => {
    expect(() => applyAsAffiliate(null, 'u1', { ...input, bankAccountNo: '12-34' }, now)).toThrow(/digits/);
  });
});
