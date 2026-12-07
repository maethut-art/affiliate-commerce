import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CommissionsService } from './commissions.service';
import { CommissionQueryDto } from './dto/commission-query.dto';
import { PayoutsService } from './payouts.service';

/** The signed-in affiliate's own earnings. */
@ApiTags('affiliate')
@Roles('BUYER', 'SELLER')
@Controller('affiliate/me')
export class MyCommissionsController {
  constructor(
    private readonly commissions: CommissionsService,
    private readonly payouts: PayoutsService,
  ) {}

  @Get('summary')
  summary(@CurrentUser() user: AuthUser) {
    return this.commissions.summary(user.id);
  }

  @Get('commissions')
  commissionList(@CurrentUser() user: AuthUser, @Query() query: CommissionQueryDto) {
    return this.commissions.list({ ...query, affiliateUserId: user.id });
  }

  @Get('payouts')
  payoutList(@CurrentUser() user: AuthUser) {
    return this.payouts.list(user.id);
  }
}
