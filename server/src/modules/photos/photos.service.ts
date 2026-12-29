import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { Keeper, Look, type Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SpaceService } from '../../storage/space.service';
import { StorageService } from '../../storage/storage.service';
import { TapesService } from '../tapes/tapes.service';
import { imageType, versions } from './images';
import { LocalPhotoDto, MovePhotoDto, PhotoDto } from './photos.dto';

export type Version = 'original' | 'view' | 'clean' | 'thumb';

type Tx = Prisma.TransactionClient;
const LIVE = { deletedAt: null };
const USUAL_WEAR = 50;

/** Without a look the stored view is the photo itself: nothing is worn. */
const recorded = ({ look, wear }: { look: Look; wear: number }) =>
  look === Look.Original ? USUAL_WEAR : wear;

@Injectable()
export class PhotosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly space: SpaceService,
    private readonly tapes: TapesService,
  ) {}

  async add(
    userId: string,
    tapeId: string,
    look: Look,
    wear: number,
    original?: Buffer,
    lookFile?: Buffer,
  ): Promise<PhotoDto> {
    await this.tapes.ensure(userId, tapeId);
    const type = original && imageType(original);
    if (!type) {
      throw new BadRequestException('This is not a JPG, PNG or WebP photo.');
    }
    const styled = look === Look.Original ? undefined : lookFile;
    if (look !== Look.Original && !(styled && imageType(styled))) {
      throw new BadRequestException('The photo with the look is missing.');
    }

    const { clean, view, thumb } = await versions(original, styled);
    const files = { original, clean, thumb, ...(view ? { view } : {}) };
    const size = Object.values(files).reduce((sum, x) => sum + x.length, 0);
    await this.space.ensure(userId, size, Keeper.Server);

    const id = randomUUID();
    try {
      for (const [version, data] of Object.entries(files)) {
        await this.storage.save(`photos/${id}/${version}`, data);
      }
      await this.append({ id, tapeId, look, wear, type, size });
    } catch (error) {
      await this.storage.remove(`photos/${id}`);
      throw error;
    }
    return {
      id,
      look,
      wear,
      recordedWear: recorded({ look, wear }),
      local: false,
      date: null,
    };
  }

  /** The device has saved the files already and only tells about them. */
  async addLocal(
    userId: string,
    tapeId: string,
    dto: LocalPhotoDto,
  ): Promise<PhotoDto> {
    await this.tapes.ensure(userId, tapeId);
    await this.space.ensure(userId, dto.size, Keeper.Device);
    const { id, look, wear } = dto;
    await this.append({ ...dto, tapeId, local: true });
    return {
      id,
      look,
      wear,
      recordedWear: recorded({ look, wear }),
      local: true,
      date: null,
    };
  }

  async send(
    userId: string,
    id: string,
    version: Version,
    res: Response,
  ): Promise<void> {
    const photo = await this.find(userId, id);
    const file =
      version === 'view' && photo.look === Look.Original ? 'clean' : version;
    await this.storage.send(
      res,
      `photos/${id}/${file}`,
      file === 'original' ? photo.type : 'image/webp',
    );
  }

  /** To another tape, or to another place on the same one. */
  async move(userId: string, id: string, dto: MovePhotoDto): Promise<void> {
    const photo = await this.find(userId, id, LIVE);
    await this.tapes.ensure(userId, dto.tapeId);
    await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, [photo.tapeId, dto.tapeId]);
      await this.place(tx, id, dto.tapeId, dto.position);
      if (photo.tapeId !== dto.tapeId) await this.renumber(tx, photo.tapeId);
    });
  }

  async setDate(
    userId: string,
    id: string,
    date: string | null,
  ): Promise<void> {
    await this.find(userId, id, LIVE);
    await this.prisma.photo.update({
      where: { id },
      data: { date: date && new Date(date) },
    });
  }

  /** The files stay as they are: the site draws the wear by itself. */
  async setWear(userId: string, id: string, wear: number): Promise<void> {
    await this.find(userId, id, LIVE);
    await this.prisma.photo.update({ where: { id }, data: { wear } });
  }

  async remove(userId: string, id: string): Promise<void> {
    const { tapeId } = await this.find(userId, id, LIVE);
    await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, [tapeId]);
      await tx.photo.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
      await this.renumber(tx, tapeId);
    });
  }

  /** Back to the place it was taken from. */
  async restore(userId: string, id: string): Promise<void> {
    const { tapeId, position, deletedAt } = await this.find(userId, id);
    if (!deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, [tapeId]);
      await this.place(tx, id, tapeId, position);
    });
  }

  /** At the end of the tape. */
  private append(
    data: Omit<
      Prisma.PhotoUncheckedCreateInput,
      'position' | 'recordedWear'
    > & {
      look: Look;
      wear: number;
    },
  ) {
    const { tapeId } = data;
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, [tapeId]);
      const position = await tx.photo.count({ where: { tapeId, ...LIVE } });
      await tx.photo.create({
        data: { ...data, recordedWear: recorded(data), position },
      });
    });
  }

  private async find(
    userId: string,
    id: string,
    where: Prisma.PhotoWhereInput = {},
  ) {
    const photo = await this.prisma.photo.findFirst({
      where: { id, tape: { userId }, ...where },
    });
    if (!photo) throw new NotFoundException('There is no such photo');
    return photo;
  }

  /** Changes of one tape wait for each other, or places would repeat. */
  private async lock(tx: Tx, tapeIds: string[]): Promise<void> {
    for (const id of [...new Set(tapeIds)].sort()) {
      await tx.$queryRaw`SELECT 1 FROM "Tape" WHERE id = ${id}::uuid FOR UPDATE`;
    }
  }

  private async place(tx: Tx, id: string, tapeId: string, position: number) {
    const others = await tx.photo.findMany({
      where: { tapeId, ...LIVE, id: { not: id } },
      orderBy: { position: 'asc' },
      select: { id: true, position: true },
    });
    const at = Math.min(position, others.length);
    await tx.photo.update({
      where: { id },
      data: { tapeId, position: at, deletedAt: null },
    });
    await this.number(tx, others, (i) => (i < at ? i : i + 1));
  }

  private async renumber(tx: Tx, tapeId: string) {
    const photos = await tx.photo.findMany({
      where: { tapeId, ...LIVE },
      orderBy: { position: 'asc' },
      select: { id: true, position: true },
    });
    await this.number(tx, photos, (i) => i);
  }

  private async number(
    tx: Tx,
    photos: { id: string; position: number }[],
    place: (index: number) => number,
  ) {
    for (const [i, photo] of photos.entries()) {
      if (photo.position === place(i)) continue;
      await tx.photo.update({
        where: { id: photo.id },
        data: { position: place(i) },
      });
    }
  }
}
