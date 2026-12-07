import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateLinkDto {
  @ApiProperty() @IsUUID() productId: string;
}
