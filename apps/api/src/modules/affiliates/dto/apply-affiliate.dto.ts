import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, IsUrl, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { CHANNEL_TYPES, type ChannelType } from '../entities/affiliate.entity';

export class ApplyAffiliateDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(80) displayName: string;
  @ApiProperty({ enum: CHANNEL_TYPES }) @IsIn(CHANNEL_TYPES) channelType: ChannelType;
  @ApiProperty() @IsUrl({ require_protocol: true }) @MaxLength(300) channelUrl: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) audienceSize?: number;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(80) bankName: string;
  @ApiProperty({ example: '1234567890' }) @Matches(/^\d{10,15}$/, { message: 'bankAccountNo must be 10-15 digits' }) bankAccountNo: string;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(120) bankAccountName: string;
}
