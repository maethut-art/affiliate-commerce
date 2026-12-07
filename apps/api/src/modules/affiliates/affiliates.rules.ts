/**
 * Pure affiliate rules: no I/O, no framework. Unit-tested in affiliates.rules.spec.ts.
 */
import { ConflictError, RuleViolation } from '../../common/exceptions/domain.exception';
import type { AffiliateApplication, AffiliateProfile, AffiliateStatus } from './entities/affiliate.entity';

export const AFFILIATE_DECISIONS = ['APPROVE', 'REJECT', 'SUSPEND', 'REINSTATE'] as const;
export type AffiliateDecision = (typeof AFFILIATE_DECISIONS)[number];

/** Anyone (buyer or seller) can apply. A rejected applicant may re-apply. */
export function applyAsAffiliate(
  existing: AffiliateProfile | null,
  userId: string,
  input: AffiliateApplication,
  now: Date,
): AffiliateProfile {
  if (existing && existing.status !== 'REJECTED') {
    throw new ConflictError(`You already have an affiliate account (${existing.status})`, 'already_applied');
  }
  if (!/^\d{10,15}$/.test(input.bankAccountNo)) {
    throw new RuleViolation('Bank account number must be 10-15 digits', 'invalid_bank_account');
  }
  return {
    ...input,
    displayName: input.displayName.trim(),
    userId,
    status: 'PENDING',
    reviewNote: null,
    reviewedBy: null,
    reviewedAt: null,
    appliedAt: now,
    updatedAt: now,
  };
}

const TRANSITIONS: Record<AffiliateDecision, { from: AffiliateStatus; to: AffiliateStatus; needsNote: boolean }> = {
  APPROVE: { from: 'PENDING', to: 'APPROVED', needsNote: false },
  REJECT: { from: 'PENDING', to: 'REJECTED', needsNote: true },
  SUSPEND: { from: 'APPROVED', to: 'SUSPENDED', needsNote: true },
  REINSTATE: { from: 'SUSPENDED', to: 'APPROVED', needsNote: false },
};

/** Admin review of an affiliate account. */
export function reviewAffiliate(
  profile: AffiliateProfile,
  decision: AffiliateDecision,
  adminId: string,
  note: string | null,
  now: Date,
): AffiliateProfile {
  const t = TRANSITIONS[decision];
  if (profile.status !== t.from) {
    throw new RuleViolation(`Cannot ${decision.toLowerCase()} an affiliate that is ${profile.status}`, 'invalid_transition');
  }
  const trimmed = note?.trim() || null;
  if (t.needsNote && !trimmed) throw new RuleViolation('A reason is required', 'note_required');
  return { ...profile, status: t.to, reviewNote: trimmed, reviewedBy: adminId, reviewedAt: now, updatedAt: now };
}

export const canEarnCommission = (p: AffiliateProfile | null): boolean => p?.status === 'APPROVED';

const LINK_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid confusion
export const LINK_CODE_LENGTH = 8;

/** `randomBytes` is injected to keep this function pure. */
export function generateLinkCode(randomBytes: (n: number) => Uint8Array): string {
  let code = '';
  for (const b of randomBytes(LINK_CODE_LENGTH)) code += LINK_ALPHABET[b % LINK_ALPHABET.length];
  return code;
}
