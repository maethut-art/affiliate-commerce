import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { SELF_REGISTER_ROLES, type SelfRegisterRole } from '../auth.constants';

export class RegisterDto {
  @ApiProperty() @Trim() @IsEmail({}, { message: 'Enter a valid email address' }) @MaxLength(200) email: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8, { message: 'Password must be at least 8 characters' }) @MaxLength(100) password: string;
  @ApiProperty() @Trim() @IsString() @MinLength(1, { message: 'Name is required' }) @MaxLength(100) name: string;
  @ApiProperty({ enum: SELF_REGISTER_ROLES }) @IsIn(SELF_REGISTER_ROLES) role: SelfRegisterRole;
}
