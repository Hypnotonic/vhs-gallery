import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';
import { Email, NewPassword, Text } from '../../common/fields';

export class SessionDto {
  @ApiProperty()
  loggedIn!: boolean;

  @ApiProperty()
  isAdmin!: boolean;
}

export class LoginDto {
  @Email()
  email!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  password!: string;
}

export class RegisterDto {
  @Text(40, 'Anna')
  name!: string;

  @Email()
  email!: string;

  @NewPassword()
  password!: string;
}

export class ForgotDto {
  @Email()
  email!: string;
}

export class ResetDto {
  @ApiProperty({ description: 'From the link in the email' })
  @IsString()
  @MaxLength(100)
  token!: string;

  @NewPassword()
  password!: string;
}
