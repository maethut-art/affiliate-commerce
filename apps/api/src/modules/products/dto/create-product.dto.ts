import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { MAX_PRICE_SATANG, MAX_STOCK } from '../products.constants';

/** Base64 data URLs are stored in products.image_url as-is. */
const IMAGE_URL = /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}|https?:\/\/\S+)$/;
/** About 1.5 MB of image bytes once base64-encoded. Keep under the JSON body limit in main.ts. */
export const MAX_IMAGE_URL_LENGTH = 2_000_000;

export class CreateProductDto {
  @ApiProperty() @IsString() @MinLength(1, { message: 'Choose a category' }) categoryId: string;
  @ApiProperty({ description: 'Unique within the seller\'s shop (case-insensitive)' }) @Trim() @IsString() @MinLength(1, { message: 'Product name is required' }) @MaxLength(200) name: string;
  @ApiProperty() @Trim() @IsString() @MaxLength(5000) description: string;
  @ApiProperty({ description: 'Price in satang (100 = 1 THB)' }) @IsInt() @Min(1) @Max(MAX_PRICE_SATANG) price: number;
  @ApiProperty() @IsInt() @Min(0) @Max(MAX_STOCK) stock: number;
  @ApiPropertyOptional({ description: 'Product photo as a base64 data URL (data:image/jpeg;base64,…), or an http(s) URL' })
  @IsOptional()
  @MaxLength(MAX_IMAGE_URL_LENGTH, { message: 'Image is too large (max about 1.5 MB)' })
  @Matches(IMAGE_URL, { message: 'imageUrl must be a JPEG, PNG or WebP base64 data URL, or an http(s) URL' })
  imageUrl?: string;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() active?: boolean;
}
