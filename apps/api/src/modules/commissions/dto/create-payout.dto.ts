import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreatePayoutDto {
  @ApiProperty() @IsUUID() affiliateUserId: string;
  @ApiProperty({ description: 'Bank transfer reference' }) @IsString() @MinLength(1) @MaxLength(100) reference: string;
}
