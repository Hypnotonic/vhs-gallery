import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsString, MaxLength } from 'class-validator';
import { Look } from '../../../generated/prisma/client';
import { Email, NewPassword, Text } from '../../common/fields';

export class AccountDto {
  @ApiProperty({ example: 'Anna' })
  name!: string;

  @ApiProperty({ example: 'anna@example.com' })
  email!: string;

  @ApiProperty({ enum: Look, enumName: 'Look' })
  look!: Look;

  @ApiProperty({ description: 'Bytes taken by photos and songs' })
  used!: number;

  @ApiProperty({ description: 'Bytes there are in all' })
  limit!: number;
}

class AccountFields {
  @Text(40, 'Anna')
  name!: string;

  @Email()
  email!: string;

  @ApiProperty({ enum: Look, enumName: 'Look' })
  @IsEnum(Look)
  look!: Look;
}

export class UpdateAccountDto extends PartialType(AccountFields) {}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @MaxLength(200)
  current!: string;

  @NewPassword()
  password!: string;
}
