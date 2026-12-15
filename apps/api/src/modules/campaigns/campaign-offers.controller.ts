import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { CampaignsService } from './campaigns.service';

@ApiTags('affiliate')
@Roles('BUYER', 'SELLER')
@Controller('affiliate/offers')
export class CampaignOffersController {
  constructor(private readonly campaigns: CampaignsService) {}

  /** Products in a running campaign and the commission each pays, highest first. */
  @Get()
  list() {
    return this.campaigns.offers();
  }
}
