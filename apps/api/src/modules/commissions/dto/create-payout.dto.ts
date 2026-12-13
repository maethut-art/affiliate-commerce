import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';

export class CreatePayoutDto {
  @ApiProperty() @IsUUID() affiliateUserId: string;
  @ApiProperty({ description: 'Bank transfer reference, unique across payouts' }) @Trim() @IsString() @MinLength(1, { message: 'Transfer reference is required' }) @MaxLength(100) reference: string;
}
