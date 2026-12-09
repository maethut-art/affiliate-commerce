import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

export class CreateProductDto {
  @ApiProperty() @IsString() categoryId: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) name: string;
  @ApiProperty() @IsString() @MaxLength(5000) description: string;
  @ApiProperty({ description: 'Price in satang (100 = 1 THB)' }) @IsInt() @Min(1) price: number;
  @ApiProperty() @IsInt() @Min(0) stock: number;
  @ApiPropertyOptional({ description: 'An http(s) URL, or a path served by the web app such as /products/earbuds.jpg' })
  @IsOptional()
  @MaxLength(500)
  @Matches(/^(https?:\/\/[^\s]+|\/[^\s/][^\s]*)$/, { message: 'imageUrl must be an http(s) URL or a path starting with /' })
  imageUrl?: string;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() active?: boolean;
}
