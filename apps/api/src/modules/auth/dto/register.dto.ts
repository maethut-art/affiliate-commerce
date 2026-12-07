import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { SELF_REGISTER_ROLES, type SelfRegisterRole } from '../auth.constants';

export class RegisterDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) @MaxLength(100) password: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(100) name: string;
  @ApiProperty({ enum: SELF_REGISTER_ROLES }) @IsIn(SELF_REGISTER_ROLES) role: SelfRegisterRole;
}
