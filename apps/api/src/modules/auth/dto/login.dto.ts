import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';

export class LoginDto {
  @ApiProperty() @Trim() @IsEmail({}, { message: 'Enter a valid email address' }) email: string;
  @ApiProperty() @IsString() @IsNotEmpty({ message: 'Password is required' }) password: string;
}
