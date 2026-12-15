import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { AFFILIATE_DECISIONS, type AffiliateDecision } from '../affiliates.rules';

export class ReviewAffiliateDto {
  @ApiProperty({ enum: AFFILIATE_DECISIONS }) @IsIn(AFFILIATE_DECISIONS) decision: AffiliateDecision;
  @ApiPropertyOptional() @Trim() @IsOptional() @IsString() @MaxLength(500) note?: string;
}
