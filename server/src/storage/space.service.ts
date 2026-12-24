import { Injectable, PayloadTooLargeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

const GB = 1024 ** 3;

/** How much of the shelf is taken. */
@Injectable()
export class SpaceService {
  readonly limit: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.limit = Number(config.get('STORAGE_LIMIT_GB') ?? 10) * GB;
  }

  async used(userId: string): Promise<number> {
    const where = { deletedAt: null, tape: { userId, deletedAt: null } };
    const [photos, songs] = await Promise.all([
      this.prisma.photo.aggregate({ where, _sum: { size: true } }),
      this.prisma.song.aggregate({ where, _sum: { size: true } }),
    ]);
    return (photos._sum.size ?? 0) + (songs._sum.size ?? 0);
  }

  async ensure(userId: string, bytes: number): Promise<void> {
    if ((await this.used(userId)) + bytes > this.limit) {
      throw new PayloadTooLargeException(
        'There is no tape left: your shelf is full. Delete something first.',
      );
    }
  }
}
