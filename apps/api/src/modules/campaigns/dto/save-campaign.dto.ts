import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsDateString, IsInt, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { MAX_CAMPAIGN_NAME, MAX_CAMPAIGN_PRODUCTS, MAX_CAMPAIGN_RATE_BPS, MIN_CAMPAIGN_RATE_BPS } from '../campaigns.rules';

export class CampaignProductDto {
  @ApiProperty() @IsUUID() productId: string;
  @ApiProperty({ description: `Commission in basis points, ${MIN_CAMPAIGN_RATE_BPS}-${MAX_CAMPAIGN_RATE_BPS} (100 = 1%)` })
  @IsInt()
  @Min(MIN_CAMPAIGN_RATE_BPS, { message: `Commission must be at least ${MIN_CAMPAIGN_RATE_BPS / 100}%` })
  @Max(MAX_CAMPAIGN_RATE_BPS, { message: `Commission must be at most ${MAX_CAMPAIGN_RATE_BPS / 100}%` })
  rateBps: number;
}

export class SaveCampaignDto {
  @ApiProperty() @Trim() @IsString() @MinLength(1, { message: 'Enter a campaign name' }) @MaxLength(MAX_CAMPAIGN_NAME) name: string;
  @ApiProperty({ description: 'ISO date-time' }) @IsDateString() startsAt: string;
  @ApiProperty({ description: 'ISO date-time, after startsAt' }) @IsDateString() endsAt: string;

  @ApiProperty({ type: [CampaignProductDto] })
  @ValidateNested({ each: true })
  @Type(() => CampaignProductDto)
  @ArrayMinSize(1, { message: 'Add at least one product' })
  @ArrayMaxSize(MAX_CAMPAIGN_PRODUCTS)
  products: CampaignProductDto[];
}
