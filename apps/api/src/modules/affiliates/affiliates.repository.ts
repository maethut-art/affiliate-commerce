import { Inject, Injectable } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { users } from '../users/entities/user.entity';
import { type AffiliateProfile, affiliates, type AffiliateStatus } from './entities/affiliate.entity';

export type AffiliateListItem = AffiliateProfile & { email: string; userName: string };

@Injectable()
export class AffiliatesRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async findByUserId(userId: string): Promise<AffiliateProfile | null> {
    const [row] = await this.db.select().from(affiliates).where(eq(affiliates.userId, userId)).limit(1);
    return row ?? null;
  }

  async findByBankAccountNo(bankAccountNo: string): Promise<AffiliateProfile | null> {
    const [row] = await this.db.select().from(affiliates).where(eq(affiliates.bankAccountNo, bankAccountNo)).limit(1);
    return row ?? null;
  }

  async save(p: AffiliateProfile): Promise<void> {
    const { userId: _userId, ...rest } = p;
    await this.db.insert(affiliates).values(p).onConflictDoUpdate({ target: affiliates.userId, set: rest });
  }

  async list(status?: AffiliateStatus): Promise<AffiliateListItem[]> {
    const rows = await this.db
      .select({ a: affiliates, email: users.email, userName: users.name })
      .from(affiliates)
      .innerJoin(users, eq(users.id, affiliates.userId))
      .where(status ? eq(affiliates.status, status) : undefined)
      .orderBy(desc(affiliates.appliedAt));
    return rows.map((r) => ({ ...r.a, email: r.email, userName: r.userName }));
  }
}
