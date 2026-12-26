import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Keeper } from '../../../generated/prisma/client';
import { LongText, Text } from '../../common/fields';

export class MemberDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Anna' })
  name!: string;

  @ApiProperty({ example: 'anna@example.com' })
  email!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty()
  isAdmin!: boolean;

  @ApiProperty()
  blocked!: boolean;

  @ApiProperty({ enum: Keeper, enumName: 'Keeper', nullable: true })
  keeper!: Keeper | null;

  @ApiProperty()
  tapes!: number;

  @ApiProperty()
  photos!: number;

  @ApiProperty()
  songs!: number;

  @ApiProperty({ description: 'Bytes taken by photos and songs' })
  used!: number;

  @ApiProperty({ description: 'Bytes there are in all' })
  limit!: number;
}

export class MembersDto {
  @ApiProperty({ type: [MemberDto] })
  members!: MemberDto[];

  @ApiProperty({ description: 'Bytes that are still free on the disk' })
  free!: number;

  @ApiProperty({ description: 'Whether the server can send emails' })
  canMail!: boolean;
}

export class UpdateMemberDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  blocked?: boolean;

  @ApiProperty({ required: false, minimum: 1, maximum: 100_000 })
  @IsOptional()
  @IsInt({ message: 'Enter whole gigabytes.' })
  @Min(1, { message: 'Give at least 1 GB.' })
  @Max(100_000, { message: 'This is too much.' })
  limitGb?: number;
}

export class LetterDto {
  @Text(150, 'About your shelf')
  subject!: string;

  @LongText(5000)
  text!: string;
}
