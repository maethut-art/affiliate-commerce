import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CreatePayoutDto } from './dto/create-payout.dto';
import { PayoutsService } from './payouts.service';

@ApiTags('admin')
@Roles('ADMIN')
@Controller('admin/payouts')
export class AdminPayoutsController {
  constructor(private readonly payouts: PayoutsService) {}

  @Get('balances')
  balances() {
    return this.payouts.payableBalances();
  }

  @Get()
  list() {
    return this.payouts.list();
  }

  @Post()
  pay(@CurrentUser() admin: AuthUser, @Body() dto: CreatePayoutDto) {
    return this.payouts.pay(admin.id, dto.affiliateUserId, dto.reference);
  }
}
