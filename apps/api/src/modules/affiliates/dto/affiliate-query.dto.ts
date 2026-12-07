import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AFFILIATE_STATUSES, type AffiliateStatus } from '../entities/affiliate.entity';

export class AffiliateQueryDto {
  @ApiPropertyOptional({ enum: AFFILIATE_STATUSES }) @IsOptional() @IsIn(AFFILIATE_STATUSES) status?: AffiliateStatus;
}
