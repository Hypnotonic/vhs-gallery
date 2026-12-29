import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { Look } from '../../../generated/prisma/client';
import { Day } from '../../common/fields';

export class PhotoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: Look, enumName: 'Look' })
  look!: Look;

  @ApiProperty({ minimum: 0, maximum: 100, description: 'How worn it looks' })
  wear!: number;

  @ApiProperty({ description: 'The wear that the stored view has' })
  recordedWear!: number;

  @ApiProperty({ description: 'The files are on the device of the owner' })
  local!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '1994-08-14',
    description: 'Nothing means the date of the tape',
  })
  date!: string | null;
}

export class UploadPhotoDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'The untouched JPG, PNG or WebP',
  })
  @IsOptional()
  original!: unknown;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    required: false,
    description:
      'A JPG with the look on it; needed for every look but Original',
  })
  @IsOptional()
  styled?: unknown;

  @ApiProperty({ enum: Look, enumName: 'Look' })
  @IsEnum(Look)
  look!: Look;

  @ApiProperty({
    minimum: 0,
    maximum: 100,
    description: 'How worn it looks; 50 is usual',
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  wear!: number;
}

/** A photo that stays on the device: only what has to be remembered. */
export class LocalPhotoDto {
  @ApiProperty({ format: 'uuid', description: 'The name of the files there' })
  @IsUUID()
  id!: string;

  @ApiProperty({ enum: Look, enumName: 'Look' })
  @IsEnum(Look)
  look!: Look;

  @ApiProperty({ minimum: 0, maximum: 100, description: 'How worn it looks' })
  @IsInt()
  @Min(0)
  @Max(100)
  wear!: number;

  @ApiProperty({ example: 'image/jpeg' })
  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  type!: string;

  @ApiProperty({ description: 'All stored versions together, in bytes' })
  @IsInt()
  @Min(1)
  @Max(100 * 1024 * 1024)
  size!: number;
}

export class DatePhotoDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: '1994-08-14',
    description: 'Nothing means the date of the tape',
  })
  @ValidateIf((dto: DatePhotoDto) => dto.date !== null)
  @Day()
  date!: string | null;
}

export class WearPhotoDto {
  @ApiProperty({ minimum: 0, maximum: 100, description: 'How worn it looks' })
  @IsInt()
  @Min(0)
  @Max(100)
  wear!: number;
}

export class MovePhotoDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  tapeId!: string;

  @ApiProperty({ description: 'Place on the tape, from 0; 0 is the cover' })
  @IsInt()
  @Min(0)
  position!: number;
}
