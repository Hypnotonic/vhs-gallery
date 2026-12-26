import {
  ConflictException,
  Injectable,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Keeper, type User } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const GB = 1024 ** 3;

/** How much of the shelf is taken. */
@Injectable()
export class SpaceService {
  /** For those who have no limit of their own. */
  private readonly limit: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.limit = Number(config.get('STORAGE_LIMIT_GB') ?? 5) * GB;
  }

  limitOf({ limitGb }: Pick<User, 'limitGb'>): number {
    return limitGb === null ? this.limit : limitGb * GB;
  }

  async used(userId: string): Promise<number> {
    const where = { deletedAt: null, tape: { userId, deletedAt: null } };
    const [photos, songs] = await Promise.all([
      this.prisma.photo.aggregate({ where, _sum: { size: true } }),
      this.prisma.song.aggregate({ where, _sum: { size: true } }),
    ]);
    return (photos._sum.size ?? 0) + (songs._sum.size ?? 0);
  }

  /** Files go only where the owner has chosen, and only while they fit. */
  async ensure(userId: string, bytes: number, keeper: Keeper): Promise<void> {
    const [used, user] = await Promise.all([
      this.used(userId),
      this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    ]);
    if (user.keeper !== keeper) {
      throw new ConflictException(
        !user.keeper
          ? 'Choose where to keep your photos first.'
          : user.keeper === Keeper.Device
            ? 'Your photos and music are kept on your device.'
            : 'Your photos and music are kept on our server.',
      );
    }
    if (used + bytes > this.limitOf(user)) {
      throw new PayloadTooLargeException(
        'There is no tape left: your shelf is full. Delete something first.',
      );
    }
  }
}
