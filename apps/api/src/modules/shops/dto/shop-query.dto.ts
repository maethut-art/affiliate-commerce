import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ShopQueryDto {
  @ApiPropertyOptional({ description: 'Part of the shop name' }) @IsOptional() @IsString() @MaxLength(100) q?: string;
}
