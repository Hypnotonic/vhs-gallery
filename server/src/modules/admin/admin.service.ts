import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SpaceService } from '../../storage/space.service';
import { StorageService } from '../../storage/storage.service';
import { AccountService } from '../account/account.service';
import { MailService } from '../mail/mail.service';
import { LetterDto, MembersDto, UpdateMemberDto } from './admin.dto';

interface Taken {
  userId: string;
  tapes: number;
  photos: number;
  songs: number;
  /** Bytes; the driver gives large sums as text. */
  used: string;
}

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly space: SpaceService,
    private readonly storage: StorageService,
    private readonly account: AccountService,
    private readonly mail: MailService,
  ) {}

  /** Everybody, newest first. Never shows what is on the tapes. */
  async findAll(): Promise<MembersDto> {
    const [users, taken, free] = await Promise.all([
      this.prisma.user.findMany({ orderBy: { createdAt: 'desc' } }),
      this.taken(),
      this.storage.free(),
    ]);
    const byUser = new Map(taken.map((item) => [item.userId, item]));
    return {
      free,
      canMail: this.mail.ready,
      members: users.map((user) => {
        const { id, name, email, createdAt, isAdmin, blockedAt, keeper } = user;
        const item = byUser.get(id);
        return {
          id,
          name,
          email,
          createdAt,
          isAdmin,
          blocked: !!blockedAt,
          keeper,
          tapes: item?.tapes ?? 0,
          photos: item?.photos ?? 0,
          songs: item?.songs ?? 0,
          used: Number(item?.used ?? 0),
          limit: this.space.limitOf(user),
        };
      }),
    };
  }

  /** A blocked person is logged out everywhere at once. */
  async update(
    id: string,
    { blocked, limitGb }: UpdateMemberDto,
  ): Promise<void> {
    if (blocked) await this.findOrdinary(id);
    await this.prisma.$transaction(async (tx) => {
      const blockedAt = blocked ? new Date() : null;
      await tx.user.update({
        where: { id },
        data: {
          limitGb,
          blockedAt: blocked === undefined ? blocked : blockedAt,
        },
      });
      if (blocked) await tx.session.deleteMany({ where: { userId: id } });
    });
  }

  async write(id: string, { subject, text }: LetterDto): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('There is no such account.');
    if (!this.mail.ready) {
      throw new UnprocessableEntityException(
        'The server has no mail settings yet: set SMTP_URL.',
      );
    }
    try {
      await this.mail.send(user.email, subject, text);
    } catch (error) {
      this.logger.error('The email was not sent', error);
      throw new UnprocessableEntityException(
        'The mail server did not take the email. The reason is in the server log.',
      );
    }
  }

  async remove(id: string): Promise<void> {
    await this.account.remove(await this.findOrdinary(id));
  }

  /** Administrators cannot lock out or delete each other or themselves. */
  private async findOrdinary(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('There is no such account.');
    if (user.isAdmin) {
      throw new ForbiddenException('This is an administrator.');
    }
    return user;
  }

  /** The same rule as in SpaceService, for everybody in one query. */
  private taken() {
    return this.prisma.$queryRaw<Taken[]>`
      SELECT t."userId",
             COUNT(*)::int AS tapes,
             COALESCE(SUM(p.count), 0)::int AS photos,
             COALESCE(SUM(s.count), 0)::int AS songs,
             (COALESCE(SUM(p.size), 0) + COALESCE(SUM(s.size), 0))::text AS used
      FROM "Tape" t
      LEFT JOIN (
        SELECT "tapeId", COUNT(*) AS count, SUM(size) AS size
        FROM "Photo" WHERE "deletedAt" IS NULL GROUP BY "tapeId"
      ) p ON p."tapeId" = t.id
      LEFT JOIN (
        SELECT "tapeId", COUNT(*) AS count, SUM(size) AS size
        FROM "Song" WHERE "deletedAt" IS NULL GROUP BY "tapeId"
      ) s ON s."tapeId" = t.id
      WHERE t."deletedAt" IS NULL
      GROUP BY t."userId"`;
  }
}
