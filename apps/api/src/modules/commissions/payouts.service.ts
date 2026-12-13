import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConflictError, RuleViolation } from '../../common/exceptions/domain.exception';
import { CommissionsRepository } from './commissions.repository';
import { assertPayable } from './commissions.rules';
import type { Payout } from './entities/payout.entity';
import { PayoutsRepository } from './payouts.repository';

@Injectable()
export class PayoutsService {
  constructor(
    private readonly payouts: PayoutsRepository,
    private readonly commissions: CommissionsRepository,
  ) {}

  payableBalances() {
    return this.commissions.payableBalances();
  }

  /** Pays every APPROVED commission of one affiliate in a single transfer. */
  async pay(adminId: string, affiliateUserId: string, reference: string): Promise<Payout> {
    const ref = reference.trim();
    if (!ref) throw new RuleViolation('Transfer reference is required', 'reference_required');
    if (await this.payouts.existsWithReference(ref)) {
      throw new ConflictError('This transfer reference was already used for another payout', 'payout_reference_taken');
    }
    const payable = await this.commissions.listPayable(affiliateUserId);
    if (payable.length === 0) throw new RuleViolation('Nothing to pay for this affiliate', 'nothing_to_pay');
    payable.forEach(assertPayable);
    const payout: Payout = {
      id: randomUUID(),
      affiliateUserId,
      amount: payable.reduce((s, c) => s + c.amount, 0),
      commissionCount: payable.length,
      reference: ref,
      paidBy: adminId,
      createdAt: new Date(),
    };
    await this.payouts.create(payout, payable.map((c) => c.id));
    return payout;
  }

  list(affiliateUserId?: string) {
    return this.payouts.list(affiliateUserId);
  }
}
