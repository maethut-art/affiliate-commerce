import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CommissionsService } from './commissions.service';

/** Commissions the signed-in seller pays affiliates, one per order an affiliate brought in. */
@ApiTags('seller')
@Roles('SELLER')
@Controller('seller/affiliate-commissions')
export class SellerCommissionsController {
  constructor(private readonly commissions: CommissionsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.commissions.list({ sellerId: user.id });
  }
}
