import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min, ValidateIf } from 'class-validator';
import { MAX_COMMISSION_BPS } from '../../../common/utils/money';

export class SetRateDto {
  @ApiProperty({ description: `Basis points, 100 = 1%, max ${MAX_COMMISSION_BPS}` })
  @IsInt()
  @Min(0)
  @Max(MAX_COMMISSION_BPS)
  bps: number;
}

export class SetCategoryRateDto {
  @ApiProperty({ nullable: true, description: 'null removes the override' })
  @ValidateIf((o) => o.bps !== null)
  @IsInt()
  @Min(0)
  @Max(MAX_COMMISSION_BPS)
  bps: number | null;
}
