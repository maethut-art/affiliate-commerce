import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class RecordClickDto {
  @ApiProperty() @IsString() @MaxLength(32) code: string;
}
