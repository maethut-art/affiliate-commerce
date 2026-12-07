import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, IsUrl, MaxLength, Min, MinLength } from 'class-validator';

export class CreateProductDto {
  @ApiProperty() @IsString() categoryId: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) name: string;
  @ApiProperty() @IsString() @MaxLength(5000) description: string;
  @ApiProperty({ description: 'Price in satang (100 = 1 THB)' }) @IsInt() @Min(1) price: number;
  @ApiProperty() @IsInt() @Min(0) stock: number;
  @ApiPropertyOptional() @IsOptional() @IsUrl() imageUrl?: string;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() active?: boolean;
}
