import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsString, MaxLength } from 'class-validator';
import { Keeper, Look } from '../../../generated/prisma/client';
import { Email, NewPassword, Text } from '../../common/fields';

export class AccountDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Anna' })
  name!: string;

  @ApiProperty({ example: 'anna@example.com' })
  email!: string;

  @ApiProperty({ enum: Look, enumName: 'Look' })
  look!: Look;

  @ApiProperty({
    enum: Keeper,
    enumName: 'Keeper',
    nullable: true,
    description: 'Where the files are kept; nothing until it is chosen',
  })
  keeper!: Keeper | null;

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

export class ChooseKeeperDto {
  @ApiProperty({ enum: Keeper, enumName: 'Keeper' })
  @IsEnum(Keeper)
  keeper!: Keeper;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @MaxLength(200)
  current!: string;

  @NewPassword()
  password!: string;
}
