import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { ConflictError } from '../../common/exceptions/domain.exception';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { affiliates } from '../affiliates/entities/affiliate.entity';
import { commissions } from './entities/commission.entity';
import { type Payout, payouts } from './entities/payout.entity';

export type PayoutView = Payout & { affiliateName: string };

@Injectable()
export class PayoutsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /** Atomically inserts the payout and marks exactly these APPROVED commissions as PAID. */
  async create(payout: Payout, commissionIds: string[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.insert(payouts).values(payout);
      const paid = await tx
        .update(commissions)
        .set({ status: 'PAID', payoutId: payout.id, updatedAt: payout.createdAt })
        .where(
          and(
            inArray(commissions.id, commissionIds),
            eq(commissions.affiliateUserId, payout.affiliateUserId),
            eq(commissions.status, 'APPROVED'),
          ),
        )
        .returning({ amount: commissions.amount });
      const total = paid.reduce((s, r) => s + r.amount, 0);
      if (paid.length !== commissionIds.length || total !== payout.amount) {
        // Something changed between reading and paying: roll back, never pay a wrong amount.
        throw new ConflictError('Payable commissions changed, please reload and try again', 'stale_payout');
      }
    });
  }

  /** Same reference ignoring case, so one bank transfer can't be recorded twice. */
  async existsWithReference(reference: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: payouts.id })
      .from(payouts)
      .where(eq(sql`lower(${payouts.reference})`, reference.toLowerCase()))
      .limit(1);
    return !!row;
  }

  async list(affiliateUserId?: string): Promise<PayoutView[]> {
    const rows = await this.db
      .select({ p: payouts, affiliateName: affiliates.displayName })
      .from(payouts)
      .innerJoin(affiliates, eq(affiliates.userId, payouts.affiliateUserId))
      .where(affiliateUserId ? eq(payouts.affiliateUserId, affiliateUserId) : undefined)
      .orderBy(desc(payouts.createdAt));
    return rows.map((r) => ({ ...r.p, affiliateName: r.affiliateName }));
  }
}
