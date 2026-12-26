import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Text } from '../../common/fields';

export const MAX_SONGS = 30;
export const MAX_BYTES = 15 * 1024 * 1024;
export const MUSIC = /^audio\/[\w.+-]+$/;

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

  @ApiProperty({ description: 'The file is on the device of the owner' })
  local!: boolean;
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

/** A song that stays on the device: only what has to be remembered. */
export class LocalSongDto extends OmitType(UploadSongDto, [
  'file',
  'peaks',
] as const) {
  @ApiProperty({ type: [Number], description: 'Loudness over the song, 0–1' })
  @IsArray()
  @ArrayMaxSize(200)
  @IsNumber({}, { each: true })
  peaks!: number[];

  @ApiProperty({ format: 'uuid', description: 'The name of the file there' })
  @IsUUID()
  id!: string;

  @ApiProperty({ example: 'audio/mpeg' })
  @Matches(MUSIC, { message: 'This does not open as music.' })
  type!: string;

  @ApiProperty({ description: 'Bytes' })
  @IsInt()
  @Min(1)
  @Max(MAX_BYTES)
  size!: number;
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
