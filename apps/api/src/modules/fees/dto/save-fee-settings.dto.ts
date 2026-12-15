import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { MAX_COMMISSION_BPS } from '../../../common/utils/money';
import { MAX_ORDER_FEE } from '../fees.rules';

export class SaveFeeSettingsDto {
  @ApiProperty({ description: 'Transaction fee on the order total, basis points (300 = 3%)' })
  @IsInt() @Min(0) @Max(MAX_COMMISSION_BPS)
  paymentFeeBps: number;

  @ApiProperty({ description: 'Flat fee per order, satang (100 = ฿1)' })
  @IsInt() @Min(0) @Max(MAX_ORDER_FEE)
  orderFee: number;

  @ApiProperty({ description: 'VAT on the platform fees, basis points (700 = 7%)' })
  @IsInt() @Min(0) @Max(MAX_COMMISSION_BPS)
  vatBps: number;
}
