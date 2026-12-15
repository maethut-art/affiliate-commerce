import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { GpRatesService } from './gp-rates.service';
import { SetCategoryRateDto, SetRateDto } from './dto/set-rate.dto';

@ApiTags('admin')
@Roles('ADMIN')
@Controller('admin/gp-rates')
export class AdminGpRatesController {
  constructor(private readonly rates: GpRatesService) {}

  @Get()
  get() {
    return this.rates.getTable();
  }

  @Put('default')
  setDefault(@CurrentUser() admin: AuthUser, @Body() dto: SetRateDto) {
    return this.rates.setDefault(admin.id, dto.bps);
  }

  @Put('categories/:categoryId')
  setCategory(@CurrentUser() admin: AuthUser, @Param('categoryId') categoryId: string, @Body() dto: SetCategoryRateDto) {
    return this.rates.setCategory(admin.id, categoryId, dto.bps);
  }
}
