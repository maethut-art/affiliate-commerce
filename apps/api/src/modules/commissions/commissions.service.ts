import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { OrderPlacedEvent, OrderStatusChangedEvent } from '../../common/events/integration-events';
import { ConflictError, NotFoundError } from '../../common/exceptions/domain.exception';
import { AffiliatesService } from '../affiliates/affiliates.service';
import { CampaignsService } from '../campaigns/campaigns.service';
import { type CommissionFilter, CommissionsRepository } from './commissions.repository';
import { applyOrderStatus, calculateItems, type CommissionDecision, createCommission, decideAttribution, reviewCommission } from './commissions.rules';

/** Commission transactions: attribution from orders at the seller's campaign rates, admin review, affiliate summary. */
@Injectable()
export class CommissionsService {
  private readonly logger = new Logger(CommissionsService.name);

  constructor(
    private readonly commissions: CommissionsRepository,
    private readonly campaigns: CampaignsService,
    private readonly affiliates: AffiliatesService,
  ) {}

  async onOrderPlaced(e: OrderPlacedEvent): Promise<void> {
    const link = e.refCode ? await this.affiliates.findLinkByCode(e.refCode) : null;
    const affiliate = link ? await this.affiliates.findProfile(link.affiliateUserId) : null;
    const decision = decideAttribution({ refCode: e.refCode, link, affiliate, buyerId: e.buyerId, sellerId: e.sellerId });
    if (!decision.attributed) {
      if (decision.reason !== 'no_ref') this.logger.log(`Order ${e.orderId} not attributed: ${decision.reason}`);
      return;
    }
    const occurredAt = new Date(e.occurredAt);
    const items = calculateItems(e.items, await this.campaigns.ratesAt(e.items.map((i) => i.productId), occurredAt));
    if (items.length === 0) {
      this.logger.log(`Order ${e.orderId} not attributed: no product is in a running campaign`);
      return;
    }
    const commission = createCommission({
      id: randomUUID(),
      orderId: e.orderId,
      orderTotal: e.total,
      buyerId: e.buyerId,
      sellerId: e.sellerId,
      link: decision.link,
      items,
      now: occurredAt,
    });
    if (await this.commissions.create(commission)) {
      this.logger.log(`Commission ${commission.amount} satang PENDING for order ${e.orderId}`);
    }
  }

  async onOrderStatusChanged(e: OrderStatusChangedEvent): Promise<void> {
    const current = await this.commissions.findByOrderId(e.orderId);
    if (!current) return;
    const next = applyOrderStatus(current, e.status, new Date(e.occurredAt));
    if (!(await this.commissions.update(next, current.status))) {
      throw new ConflictError(`Commission for order ${e.orderId} changed concurrently`, 'stale_commission');
    }
  }

  list(filter: CommissionFilter) {
    return this.commissions.list(filter);
  }

  async review(adminId: string, id: string, decision: CommissionDecision, note: string | null) {
    const current = await this.commissions.findById(id);
    if (!current) throw new NotFoundError('Commission not found');
    const next = reviewCommission(current, decision, adminId, note, new Date());
    if (!(await this.commissions.update(next, current.status))) {
      throw new ConflictError('Commission was changed by someone else, please reload', 'stale_commission');
    }
    return next;
  }

  summary(affiliateUserId: string) {
    return this.commissions.summary(affiliateUserId);
  }
}
