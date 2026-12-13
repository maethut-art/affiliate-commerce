import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { CHANNEL_TYPES, type ChannelType } from '../entities/affiliate.entity';

export class ApplyAffiliateDto {
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(80) displayName: string;
  @ApiProperty({ enum: CHANNEL_TYPES }) @IsIn(CHANNEL_TYPES) channelType: ChannelType;
  @ApiProperty() @Trim() @IsUrl({ require_protocol: true, protocols: ['http', 'https'] }, { message: 'channelUrl must be a link starting with http:// or https://' }) @MaxLength(300) channelUrl: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(2_000_000_000) audienceSize?: number;
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(80) bankName: string;
  @ApiProperty({ example: '1234567890' }) @Trim() @Matches(/^\d{10,15}$/, { message: 'bankAccountNo must be 10-15 digits' }) bankAccountNo: string;
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(120) bankAccountName: string;
}
