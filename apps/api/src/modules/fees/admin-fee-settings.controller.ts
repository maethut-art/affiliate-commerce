import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { SaveFeeSettingsDto } from './dto/save-fee-settings.dto';
import { FeeSettingsService } from './fee-settings.service';

@ApiTags('admin')
@Roles('ADMIN')
@Controller('admin/fee-settings')
export class AdminFeeSettingsController {
  constructor(private readonly settings: FeeSettingsService) {}

  @Get()
  get() {
    return this.settings.get();
  }

  @Put()
  save(@CurrentUser() admin: AuthUser, @Body() dto: SaveFeeSettingsDto) {
    return this.settings.save(admin.id, { paymentFeeBps: dto.paymentFeeBps, orderFee: dto.orderFee, vatBps: dto.vatBps });
  }
}
