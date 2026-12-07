import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { COMMISSION_STATUSES, type CommissionStatus } from '../entities/commission.entity';

export class CommissionQueryDto {
  @ApiPropertyOptional({ enum: COMMISSION_STATUSES }) @IsOptional() @IsIn(COMMISSION_STATUSES) status?: CommissionStatus;
}
