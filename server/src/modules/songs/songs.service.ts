import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { Keeper } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SpaceService } from '../../storage/space.service';
import { StorageService } from '../../storage/storage.service';
import { TapeDto } from '../tapes/tapes.dto';
import { TapesService } from '../tapes/tapes.service';
import {
  LocalSongDto,
  MUSIC,
  PlaylistDto,
  SongDto,
  UploadSongDto,
} from './songs.dto';

@Injectable()
export class SongsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly space: SpaceService,
    private readonly tapes: TapesService,
  ) {}

  /** The song waits as deleted until the playlist is saved with it. */
  async add(
    userId: string,
    tapeId: string,
    { name, duration, peaks }: UploadSongDto,
    file?: Express.Multer.File,
  ): Promise<SongDto> {
    await this.tapes.ensure(userId, tapeId);
    if (!file || !MUSIC.test(file.mimetype)) {
      throw new BadRequestException('This does not open as music.');
    }
    await this.space.ensure(userId, file.size, Keeper.Server);
    const id = randomUUID();
    try {
      await this.storage.save(`songs/${id}`, file.buffer);
      await this.prisma.song.create({
        data: {
          id,
          tapeId,
          name,
          duration,
          peaks,
          type: file.mimetype,
          size: file.size,
          deletedAt: new Date(),
        },
      });
    } catch (error) {
      await this.storage.remove(`songs/${id}`);
      throw error;
    }
    return { id, name, duration, peaks, start: 0, local: false };
  }

  /** The same for a file that the device has saved already. */
  async addLocal(
    userId: string,
    tapeId: string,
    dto: LocalSongDto,
  ): Promise<SongDto> {
    await this.tapes.ensure(userId, tapeId);
    await this.space.ensure(userId, dto.size, Keeper.Device);
    await this.prisma.song.create({
      data: { ...dto, tapeId, local: true, deletedAt: new Date() },
    });
    const { id, name, duration, peaks } = dto;
    return { id, name, duration, peaks, start: 0, local: true };
  }

  /** The list replaces the old one; songs that are not on it are deleted. */
  async savePlaylist(
    userId: string,
    tapeId: string,
    { songs, shuffle }: PlaylistDto,
  ): Promise<TapeDto> {
    await this.tapes.ensure(userId, tapeId);
    const ids = songs.map((song) => song.id);
    await this.prisma.$transaction(async (tx) => {
      const found = await tx.song.findMany({
        where: { tapeId, id: { in: ids } },
        select: { id: true, duration: true },
      });
      if (found.length !== ids.length) {
        throw new NotFoundException(
          'A song on this list is gone. Add it again.',
        );
      }
      const durations = new Map(found.map((s) => [s.id, s.duration]));
      await tx.song.updateMany({
        where: { tapeId, id: { notIn: ids }, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      for (const [position, { id, start }] of songs.entries()) {
        await tx.song.update({
          where: { id },
          data: {
            position,
            start: Math.min(start, durations.get(id) ?? 0),
            deletedAt: null,
          },
        });
      }
      await tx.tape.update({ where: { id: tapeId }, data: { shuffle } });
    });
    return this.tapes.find(tapeId);
  }

  async send(userId: string, id: string, res: Response): Promise<void> {
    const song = await this.prisma.song.findFirst({
      where: { id, tape: { userId } },
      select: { type: true },
    });
    if (!song) throw new NotFoundException('There is no such song');
    await this.storage.send(res, `songs/${id}`, song.type);
  }
}
