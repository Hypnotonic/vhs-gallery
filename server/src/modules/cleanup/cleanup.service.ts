import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../../storage/storage.service';

const HOUR = 3_600_000;

/** Once an hour removes for good what was deleted more than an hour ago. */
@Injectable()
export class CleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CleanupService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      this.run().catch((error) => this.logger.error('Cleanup failed', error));
    }, HOUR);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  async run(before = new Date(Date.now() - HOUR)): Promise<void> {
    const deletedAt = { lt: before };
    const where = { OR: [{ deletedAt }, { tape: { deletedAt } }] };
    const select = { id: true };
    const [photos, songs] = await Promise.all([
      this.prisma.photo.findMany({ where, select }),
      this.prisma.song.findMany({ where, select }),
    ]);
    // Files first: if this stops halfway, the next run still knows about them.
    for (const { id } of photos) await this.storage.remove(`photos/${id}`);
    for (const { id } of songs) await this.storage.remove(`songs/${id}`);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.photo.deleteMany({
        where: { id: { in: photos.map((x) => x.id) } },
      }),
      this.prisma.song.deleteMany({
        where: { id: { in: songs.map((x) => x.id) } },
      }),
      this.prisma.tape.deleteMany({ where: { deletedAt } }),
      this.prisma.session.deleteMany({ where: { expiresAt: { lt: now } } }),
      this.prisma.passwordReset.deleteMany({
        where: { expiresAt: { lt: now } },
      }),
    ]);
  }
}
