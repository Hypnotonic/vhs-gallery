import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTapeDto, TapeDto, UpdateTapeDto } from './tapes.dto';

const CONTENT = {
  photos: {
    where: { deletedAt: null },
    orderBy: { position: 'asc' },
    select: {
      id: true,
      look: true,
      wear: true,
      recordedWear: true,
      local: true,
      date: true,
    },
  },
  songs: {
    where: { deletedAt: null },
    orderBy: { position: 'asc' },
    select: {
      id: true,
      name: true,
      duration: true,
      start: true,
      peaks: true,
      local: true,
    },
  },
} satisfies Prisma.TapeInclude;

type FullTape = Prisma.TapeGetPayload<{ include: typeof CONTENT }>;

/** "1994-08-14" is stored as midnight UTC. */
const day = (date: Date) => date.toISOString().slice(0, 10);

const view = (tape: FullTape): TapeDto => ({
  id: tape.id,
  name: tape.name,
  genre: tape.genre,
  date: day(tape.date),
  color: tape.color,
  sleeve: tape.sleeve,
  shuffle: tape.shuffle,
  photos: tape.photos.map((photo) => ({
    ...photo,
    date: photo.date && day(photo.date),
  })),
  songs: tape.songs,
});

const fields = <T extends UpdateTapeDto>({ date, ...rest }: T) => ({
  ...rest,
  ...(date === undefined ? {} : { date: new Date(date) }),
});

@Injectable()
export class TapesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first, the way they stand on the shelf. */
  async findAll(userId: string): Promise<TapeDto[]> {
    const tapes = await this.prisma.tape.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      include: CONTENT,
    });
    return tapes.map(view);
  }

  async create(userId: string, dto: CreateTapeDto): Promise<TapeDto> {
    const { name, genre, color, sleeve, date } = dto;
    const tape = await this.prisma.tape.create({
      data: { userId, name, genre, color, sleeve, date: new Date(date) },
      include: CONTENT,
    });
    return view(tape);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateTapeDto,
  ): Promise<TapeDto> {
    await this.ensure(userId, id);
    const tape = await this.prisma.tape.update({
      where: { id },
      data: fields(dto),
      include: CONTENT,
    });
    return view(tape);
  }

  /** Hidden at once, removed for good later; until then it can come back. */
  async remove(userId: string, id: string): Promise<void> {
    await this.ensure(userId, id);
    await this.prisma.tape.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(userId: string, id: string): Promise<TapeDto> {
    const { count } = await this.prisma.tape.updateMany({
      where: { id, userId },
      data: { deletedAt: null },
    });
    if (!count) throw new NotFoundException('This tape is gone');
    return this.find(id);
  }

  async find(id: string): Promise<TapeDto> {
    return view(
      await this.prisma.tape.findUniqueOrThrow({
        where: { id },
        include: CONTENT,
      }),
    );
  }

  async ensure(userId: string, id: string): Promise<void> {
    const tape = await this.prisma.tape.findFirst({
      where: { id, userId, deletedAt: null },
      select: { id: true },
    });
    if (!tape) throw new NotFoundException('There is no such tape');
  }
}
