import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import type { CommissionDecision } from '../commissions.rules';

export class ReviewCommissionDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'] }) @IsIn(['APPROVE', 'REJECT']) decision: CommissionDecision;
  @ApiPropertyOptional() @Trim() @IsOptional() @IsString() @MaxLength(500) note?: string;
}
