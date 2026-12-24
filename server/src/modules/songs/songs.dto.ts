import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Text } from '../../common/fields';

export const MAX_SONGS = 30;

export class SongDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Slow waves' })
  name!: string;

  @ApiProperty({ description: 'Seconds' })
  duration!: number;

  @ApiProperty({ description: 'The second it starts to play from' })
  start!: number;

  @ApiProperty({ type: [Number], description: 'Loudness over the song, 0–1' })
  peaks!: number[];
}

/** Numbers come from the browser, which has already opened the song. */
export class UploadSongDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  @IsOptional()
  file!: unknown;

  @Text(200, 'Slow waves')
  name!: string;

  @ApiProperty({ description: 'Seconds' })
  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(6 * 3600)
  duration!: number;

  @ApiProperty({ type: String, description: 'A JSON list of numbers, 0–1' })
  @Transform(({ value }: { value: unknown }) => {
    try {
      return typeof value === 'string' ? (JSON.parse(value) as unknown) : value;
    } catch {
      return null;
    }
  })
  @IsArray()
  @ArrayMaxSize(200)
  @IsNumber({}, { each: true })
  peaks!: number[];
}

export class PlaylistSongDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  start!: number;
}

export class PlaylistDto {
  @ApiProperty({ type: [PlaylistSongDto], description: 'In playing order' })
  @IsArray()
  @ArrayMaxSize(MAX_SONGS, {
    message: `A tape holds ${MAX_SONGS} songs at most.`,
  })
  @ArrayUnique((song: PlaylistSongDto) => song.id)
  @ValidateNested({ each: true })
  @Type(() => PlaylistSongDto)
  songs!: PlaylistSongDto[];

  @ApiProperty()
  @IsBoolean()
  shuffle!: boolean;
}
