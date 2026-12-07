import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CommissionsService } from './commissions.service';
import { CommissionQueryDto } from './dto/commission-query.dto';
import { ReviewCommissionDto } from './dto/review-commission.dto';

@ApiTags('admin')
@Roles('ADMIN')
@Controller('admin/commissions')
export class AdminCommissionsController {
  constructor(private readonly commissions: CommissionsService) {}

  @Get()
  list(@Query() query: CommissionQueryDto) {
    return this.commissions.list(query);
  }

  @Post(':id/review')
  @HttpCode(200)
  review(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReviewCommissionDto) {
    return this.commissions.review(admin.id, id, dto.decision, dto.note ?? null);
  }
}
