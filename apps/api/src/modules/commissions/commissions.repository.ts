import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { affiliateClicks, affiliateLinks } from '../affiliates/entities/affiliate-link.entity';
import { affiliates } from '../affiliates/entities/affiliate.entity';
import { type Commission, type CommissionItem, commissionItems, commissions, type CommissionStatus } from './entities/commission.entity';

export interface CommissionFilter {
  status?: CommissionStatus;
  affiliateUserId?: string;
  sellerId?: string;
}
export type CommissionView = Commission & { affiliateName: string };
export interface AffiliateSummary {
  clicks: number;
  orders: number;
  pendingAmount: number;
  approvedAmount: number;
  paidAmount: number;
  rejectedAmount: number;
}
export interface PayableBalance {
  affiliateUserId: string;
  displayName: string;
  bankName: string;
  bankAccountNo: string;
  bankAccountName: string;
  amount: number;
  commissionCount: number;
}

const sumIf = (status: CommissionStatus) =>
  sql<number>`coalesce(sum(case when ${commissions.status} = ${status} then ${commissions.amount} end), 0)`.mapWith(Number);

@Injectable()
export class CommissionsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  findById(id: string) {
    return this.one(eq(commissions.id, id));
  }

  findByOrderId(orderId: string) {
    return this.one(eq(commissions.orderId, orderId));
  }

  /** Idempotent on orderId: returns false if a commission for the order already exists. */
  async create(c: Commission): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const { items, ...row } = c;
      const inserted = await tx.insert(commissions).values(row).onConflictDoNothing({ target: commissions.orderId }).returning({ id: commissions.id });
      if (inserted.length === 0) return false;
      if (items.length) await tx.insert(commissionItems).values(items.map((i) => ({ ...i, commissionId: c.id })));
      return true;
    });
  }

  /** Saves status fields if the stored status still equals `expectedStatus` (optimistic lock). */
  async update(c: Commission, expectedStatus: CommissionStatus): Promise<boolean> {
    const rows = await this.db
      .update(commissions)
      .set({
        status: c.status,
        orderStatus: c.orderStatus,
        reviewNote: c.reviewNote,
        reviewedBy: c.reviewedBy,
        reviewedAt: c.reviewedAt,
        payoutId: c.payoutId,
        updatedAt: c.updatedAt,
      })
      .where(and(eq(commissions.id, c.id), eq(commissions.status, expectedStatus)))
      .returning({ id: commissions.id });
    return rows.length > 0;
  }

  async list(filter: CommissionFilter): Promise<CommissionView[]> {
    const where: SQL[] = [];
    if (filter.status) where.push(eq(commissions.status, filter.status));
    if (filter.affiliateUserId) where.push(eq(commissions.affiliateUserId, filter.affiliateUserId));
    if (filter.sellerId) where.push(eq(commissions.sellerId, filter.sellerId));
    const rows = await this.db
      .select({ c: commissions, affiliateName: affiliates.displayName })
      .from(commissions)
      .innerJoin(affiliates, eq(affiliates.userId, commissions.affiliateUserId))
      .where(and(...where))
      .orderBy(desc(commissions.createdAt))
      .limit(500);
    const items = await this.itemsFor(rows.map((r) => r.c.id));
    return rows.map((r) => ({ ...r.c, affiliateName: r.affiliateName, items: items.get(r.c.id) ?? [] }));
  }

  async summary(affiliateUserId: string): Promise<AffiliateSummary> {
    const [[clickRow], [c]] = await Promise.all([
      this.db
        .select({ n: count() })
        .from(affiliateClicks)
        .innerJoin(affiliateLinks, eq(affiliateLinks.id, affiliateClicks.linkId))
        .where(eq(affiliateLinks.affiliateUserId, affiliateUserId)),
      this.db
        .select({
          orders: count(),
          pendingAmount: sumIf('PENDING'),
          approvedAmount: sumIf('APPROVED'),
          paidAmount: sumIf('PAID'),
          rejectedAmount: sumIf('REJECTED'),
        })
        .from(commissions)
        .where(eq(commissions.affiliateUserId, affiliateUserId)),
    ]);
    return { clicks: clickRow?.n ?? 0, ...c };
  }

  payableBalances(): Promise<PayableBalance[]> {
    return this.db
      .select({
        affiliateUserId: affiliates.userId,
        displayName: affiliates.displayName,
        bankName: affiliates.bankName,
        bankAccountNo: affiliates.bankAccountNo,
        bankAccountName: affiliates.bankAccountName,
        amount: sql<number>`sum(${commissions.amount})`.mapWith(Number),
        commissionCount: count(),
      })
      .from(commissions)
      .innerJoin(affiliates, eq(affiliates.userId, commissions.affiliateUserId))
      .where(eq(commissions.status, 'APPROVED'))
      .groupBy(affiliates.userId)
      .orderBy(desc(sql`sum(${commissions.amount})`));
  }

  async listPayable(affiliateUserId: string): Promise<Commission[]> {
    const rows = await this.db
      .select()
      .from(commissions)
      .where(and(eq(commissions.affiliateUserId, affiliateUserId), eq(commissions.status, 'APPROVED')));
    const items = await this.itemsFor(rows.map((r) => r.id));
    return rows.map((r) => ({ ...r, items: items.get(r.id) ?? [] }));
  }

  private async one(where: SQL): Promise<Commission | null> {
    const [row] = await this.db.select().from(commissions).where(where).limit(1);
    if (!row) return null;
    const items = await this.itemsFor([row.id]);
    return { ...row, items: items.get(row.id) ?? [] };
  }

  private async itemsFor(ids: string[]): Promise<Map<string, CommissionItem[]>> {
    const map = new Map<string, CommissionItem[]>();
    if (ids.length === 0) return map;
    const rows = await this.db.select().from(commissionItems).where(inArray(commissionItems.commissionId, ids));
    for (const { id: _id, commissionId, ...item } of rows) {
      map.set(commissionId, [...(map.get(commissionId) ?? []), item]);
    }
    return map;
  }
}
