import { Injectable } from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { ConflictError, ForbiddenError, NotFoundError, RuleViolation } from '../../common/exceptions/domain.exception';
import type { Role } from '../../common/interfaces/auth-user.interface';
import { ProductsService } from '../products/products.service';
import { AffiliateLinksRepository } from './affiliate-links.repository';
import { AffiliatesRepository } from './affiliates.repository';
import { type AffiliateDecision, applyAsAffiliate, canEarnCommission, generateLinkCode, reviewAffiliate } from './affiliates.rules';
import type { AffiliateLink } from './entities/affiliate-link.entity';
import type { AffiliateApplication, AffiliateProfile, AffiliateStatus } from './entities/affiliate.entity';

/** Affiliate registration, admin approval, links and click tracking. */
@Injectable()
export class AffiliatesService {
  constructor(
    private readonly affiliates: AffiliatesRepository,
    private readonly links: AffiliateLinksRepository,
    private readonly products: ProductsService,
  ) {}

  async apply(userId: string, role: Role, input: AffiliateApplication): Promise<AffiliateProfile> {
    if (role === 'ADMIN') throw new ForbiddenError('Admins cannot be affiliates', 'admin_not_allowed');
    const existing = await this.affiliates.findByUserId(userId);
    const profile = applyAsAffiliate(existing, userId, input, new Date());
    // One bank account per affiliate: stops one person collecting through several accounts.
    const sameBank = await this.affiliates.findByBankAccountNo(profile.bankAccountNo);
    if (sameBank && sameBank.userId !== userId) {
      throw new ConflictError('This bank account is already used by another affiliate', 'bank_account_taken');
    }
    await this.affiliates.save(profile);
    return profile;
  }

  findProfile(userId: string) {
    return this.affiliates.findByUserId(userId);
  }

  list(status?: AffiliateStatus) {
    return this.affiliates.list(status);
  }

  async review(adminId: string, userId: string, decision: AffiliateDecision, note: string | null) {
    const profile = await this.affiliates.findByUserId(userId);
    if (!profile) throw new NotFoundError('Affiliate not found');
    const next = reviewAffiliate(profile, decision, adminId, note, new Date());
    await this.affiliates.save(next);
    return next;
  }

  findLinkByCode(code: string) {
    return this.links.findByCode(code.trim().toUpperCase());
  }

  /** Returns the affiliate's existing link for the product, or creates one. */
  async createLink(userId: string, productId: string): Promise<AffiliateLink> {
    if (!canEarnCommission(await this.affiliates.findByUserId(userId))) {
      throw new ForbiddenError('Your affiliate account is not approved', 'affiliate_not_approved');
    }
    await this.products.getById(productId); // 404 unless the product exists and is active
    const existing = await this.links.findByAffiliateAndProduct(userId, productId);
    if (existing) return existing;

    for (let attempt = 0; attempt < 5; attempt++) {
      const link: AffiliateLink = {
        id: randomUUID(),
        code: generateLinkCode((n) => randomBytes(n)),
        affiliateUserId: userId,
        productId,
        createdAt: new Date(),
      };
      if (await this.links.create(link)) return link;
      // Lost a race for the same product: return the winner instead of making a duplicate.
      const raced = await this.links.findByAffiliateAndProduct(userId, productId);
      if (raced) return raced;
    }
    throw new ConflictError('Could not allocate a link code, try again', 'code_collision');
  }

  listLinks(userId: string) {
    return this.links.listWithStats(userId);
  }

  /**
   * Public: called when a visitor lands with ?ref=CODE.
   * Only links of APPROVED affiliates resolve, so suspended affiliates stop collecting clicks.
   */
  async recordClick(code: string, userAgent: string | null): Promise<{ productId: string; code: string }> {
    const link = await this.findLinkByCode(code);
    if (!link) throw new NotFoundError('Unknown affiliate link');
    if (!canEarnCommission(await this.affiliates.findByUserId(link.affiliateUserId))) {
      throw new RuleViolation('This affiliate link is no longer active', 'link_inactive');
    }
    await this.links.recordClick(link.id, new Date(), userAgent?.slice(0, 300) ?? null);
    return { productId: link.productId, code: link.code };
  }
}
