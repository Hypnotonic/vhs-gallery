import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsIn, IsISO8601, Matches } from 'class-validator';
import { Genre } from '../../../generated/prisma/client';
import { Text } from '../../common/fields';
import { PhotoDto } from '../photos/photos.dto';
import { SongDto } from '../songs/songs.dto';

/** The colors of the stickers: orange, teal, red, yellow, blue. */
export const COLORS = ['#F0954D', '#2BAFAA', '#E4432B', '#F5C542', '#7F9CCB'];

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
}

export class UpdateTapeDto extends PartialType(CreateTapeDto) {}
