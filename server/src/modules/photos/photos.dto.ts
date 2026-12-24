import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsUUID, Min } from 'class-validator';
import { Look } from '../../../generated/prisma/client';

export class PhotoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: Look, enumName: 'Look' })
  look!: Look;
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
