import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CampaignsService } from './campaigns.service';
import type { CampaignDraft } from './entities/campaign.entity';
import { SaveCampaignDto } from './dto/save-campaign.dto';

const toDraft = (dto: SaveCampaignDto): CampaignDraft => ({
  name: dto.name,
  startsAt: new Date(dto.startsAt),
  endsAt: new Date(dto.endsAt),
  products: dto.products.map((p) => ({ productId: p.productId, rateBps: p.rateBps })),
});

@ApiTags('seller')
@Roles('SELLER')
@Controller('seller/campaigns')
export class SellerCampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.campaigns.listForSeller(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: SaveCampaignDto) {
    return this.campaigns.create(user.id, toDraft(dto));
  }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveCampaignDto) {
    return this.campaigns.update(user.id, id, toDraft(dto));
  }

  /** Ends a running campaign now, or calls off a scheduled one. */
  @Post(':id/end')
  @HttpCode(200)
  end(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.campaigns.end(user.id, id);
  }
}
