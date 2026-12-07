import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateNested } from 'class-validator';

export class CartLineDto {
  @ApiProperty() @IsUUID() productId: string;
  @ApiProperty() @IsInt() @Min(1) @Max(999) quantity: number;
}

export class CheckoutDto {
  @ApiProperty({ type: [CartLineDto] })
  @ValidateNested({ each: true })
  @Type(() => CartLineDto)
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  items: CartLineDto[];

  @ApiPropertyOptional({ description: 'Affiliate link code captured from ?ref=' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  refCode?: string;
}
