import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AffiliatesService } from './affiliates.service';
import { AffiliateQueryDto } from './dto/affiliate-query.dto';
import { ReviewAffiliateDto } from './dto/review-affiliate.dto';

@ApiTags('admin')
@Roles('ADMIN')
@Controller('admin/affiliates')
export class AdminAffiliatesController {
  constructor(private readonly affiliates: AffiliatesService) {}

  @Get()
  list(@Query() query: AffiliateQueryDto) {
    return this.affiliates.list(query.status);
  }

  @Post(':userId/review')
  @HttpCode(200)
  review(@CurrentUser() admin: AuthUser, @Param('userId', ParseUUIDPipe) userId: string, @Body() dto: ReviewAffiliateDto) {
    return this.affiliates.review(admin.id, userId, dto.decision, dto.note ?? null);
  }
}
