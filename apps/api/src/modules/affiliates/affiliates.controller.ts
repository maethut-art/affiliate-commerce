import { Body, Controller, Get, Headers, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AffiliatesService } from './affiliates.service';
import { ApplyAffiliateDto } from './dto/apply-affiliate.dto';
import { CreateLinkDto } from './dto/create-link.dto';
import { RecordClickDto } from './dto/record-click.dto';

@ApiTags('affiliate')
@Controller('affiliate')
export class AffiliatesController {
  constructor(private readonly affiliates: AffiliatesService) {}

  /** Called by the storefront when a visitor lands with ?ref=CODE. */
  @Public()
  @Post('clicks')
  @HttpCode(200)
  recordClick(@Body() dto: RecordClickDto, @Headers('user-agent') userAgent?: string) {
    return this.affiliates.recordClick(dto.code, userAgent ?? null);
  }

  @Roles('BUYER', 'SELLER')
  @Get('me')
  async profile(@CurrentUser() user: AuthUser) {
    return { profile: await this.affiliates.findProfile(user.id) };
  }

  @Roles('BUYER', 'SELLER')
  @Post('me/apply')
  apply(@CurrentUser() user: AuthUser, @Body() dto: ApplyAffiliateDto) {
    return this.affiliates.apply(user.id, user.role, { ...dto, audienceSize: dto.audienceSize ?? null });
  }

  @Roles('BUYER', 'SELLER')
  @Get('me/links')
  links(@CurrentUser() user: AuthUser) {
    return this.affiliates.listLinks(user.id);
  }

  @Roles('BUYER', 'SELLER')
  @Post('me/links')
  createLink(@CurrentUser() user: AuthUser, @Body() dto: CreateLinkDto) {
    return this.affiliates.createLink(user.id, dto.productId);
  }
}
