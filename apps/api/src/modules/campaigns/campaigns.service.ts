import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ForbiddenError, NotFoundError } from '../../common/exceptions/domain.exception';
import { ProductsService } from '../products/products.service';
import { assertEditable, campaignStatus, endCampaign, validateCampaign } from './campaigns.rules';
import { type CampaignRow, CampaignsRepository } from './campaigns.repository';
import type { Campaign, CampaignDraft } from './entities/campaign.entity';

/** Commission rate on a product from the campaign running at that time. */
export interface CampaignRate {
  rateBps: number;
  campaignId: string;
}

/** Sellers' affiliate campaigns: which products pay affiliates a commission, how much, and when. */
@Injectable()
export class CampaignsService {
  constructor(
    private readonly campaigns: CampaignsRepository,
    private readonly products: ProductsService,
  ) {}

  async listForSeller(sellerId: string) {
    const now = new Date();
    return (await this.campaigns.listBySeller(sellerId)).map((c) => this.view(c, now));
  }

  async create(sellerId: string, draft: CampaignDraft) {
    const now = new Date();
    const valid = await this.validate(sellerId, draft, null, now);
    const campaign: Campaign = { ...valid, id: randomUUID(), sellerId, createdAt: now, updatedAt: now };
    await this.campaigns.insert(campaign);
    return this.view((await this.campaigns.findById(campaign.id))!, now);
  }

  async update(sellerId: string, id: string, draft: CampaignDraft) {
    const now = new Date();
    const current = await this.owned(sellerId, id);
    assertEditable(current, now);
    const valid = await this.validate(sellerId, draft, id, now);
    await this.campaigns.replace({ ...current, ...valid, updatedAt: now });
    return this.view((await this.campaigns.findById(id))!, now);
  }

  async end(sellerId: string, id: string) {
    const now = new Date();
    const ended = endCampaign(await this.owned(sellerId, id), now);
    await this.campaigns.setPeriod(ended);
    return this.view((await this.campaigns.findById(id))!, now);
  }

  /** Products affiliates earn on right now, for the affiliate dashboard. */
  offers() {
    return this.campaigns.offers(new Date());
  }

  /** Commission rate per product at time `at`. Products not in a running campaign are left out. */
  async ratesAt(productIds: string[], at: Date): Promise<Map<string, CampaignRate>> {
    const map = new Map<string, CampaignRate>();
    for (const r of await this.campaigns.ratesAt(productIds, at)) {
      // Campaigns of one product never overlap; if they ever did, the affiliate gets the higher rate.
      if ((map.get(r.productId)?.rateBps ?? -1) < r.rateBps) map.set(r.productId, { rateBps: r.rateBps, campaignId: r.campaignId });
    }
    return map;
  }

  private async owned(sellerId: string, id: string): Promise<CampaignRow> {
    const c = await this.campaigns.findById(id);
    if (!c) throw new NotFoundError('Campaign not found');
    if (c.sellerId !== sellerId) throw new ForbiddenError('This campaign does not belong to you', 'not_owner');
    return c;
  }

  private async validate(sellerId: string, draft: CampaignDraft, id: string | null, now: Date) {
    const [mine, others] = await Promise.all([this.products.list({ sellerId }), this.campaigns.listBySeller(sellerId)]);
    return validateCampaign({
      draft,
      ownProducts: new Map(mine.map((p) => [p.id, p.name])),
      others: others.filter((c) => c.id !== id),
      now,
    });
  }

  private view(c: CampaignRow, now: Date) {
    return { ...c, status: campaignStatus(c, now) };
  }
}
