import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsIn, IsISO8601, Matches } from 'class-validator';
import { Genre, Sleeve } from '../../../generated/prisma/client';
import { Text } from '../../common/fields';
import { PhotoDto } from '../photos/photos.dto';
import { SongDto } from '../songs/songs.dto';

/** Printing inks of old tape boxes; their names are in the client. */
export const COLORS = [
  '#F0954D',
  '#2BAFAA',
  '#E4432B',
  '#F5C542',
  '#7F9CCB',
  '#D23C77',
  '#7A4FA3',
  '#2F56A6',
  '#5E9A48',
  '#8C8478',
];

export class TapeDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Summer, sea' })
  name!: string;

  @ApiProperty({ enum: Genre, enumName: 'Genre' })
  genre!: Genre;

  @ApiProperty({ example: '1994-08-14' })
  date!: string;

  @ApiProperty({ enum: COLORS, enumName: 'Color' })
  color!: string;

  @ApiProperty({ enum: Sleeve, enumName: 'Sleeve' })
  sleeve!: Sleeve;

  @ApiProperty({ description: 'Play the songs in a random order' })
  shuffle!: boolean;

  @ApiProperty({ type: [PhotoDto], description: 'The first one is the cover' })
  photos!: PhotoDto[];

  @ApiProperty({ type: [SongDto] })
  songs!: SongDto[];
}

export class CreateTapeDto {
  @Text(28, 'Summer, sea')
  name!: string;

  @ApiProperty({ enum: Genre, enumName: 'Genre' })
  @IsEnum(Genre)
  genre!: Genre;

  @ApiProperty({ example: '1994-08-14' })
  @Matches(/^\d{4}-\d\d-\d\d$/, { message: 'Pick a full date.' })
  @IsISO8601({ strict: true }, { message: 'There is no such date.' })
  date!: string;

  @ApiProperty({ enum: COLORS, enumName: 'Color' })
  @IsIn(COLORS)
  color!: string;

  @ApiProperty({ enum: Sleeve, enumName: 'Sleeve' })
  @IsEnum(Sleeve)
  sleeve!: Sleeve;
}

export class UpdateTapeDto extends PartialType(CreateTapeDto) {}
