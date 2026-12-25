import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { Attempts } from '../../common/attempts';
import {
  checkPassword,
  hashPassword,
  hashToken,
  newToken,
} from '../../common/secrets';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { LoginDto, RegisterDto, ResetDto } from './auth.dto';

const HOUR = 3_600_000;
export const SESSION_MS = 30 * 24 * HOUR;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly logins = new Attempts(10, 15);
  private readonly letters = new Attempts(3, 15);
  /** Compared with when there is no such account, so both answers take as long. */
  private readonly nobody = hashPassword(newToken());

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  /** Creates the account and returns the value of the session cookie. */
  async register({ name, email, password }: RegisterDto): Promise<string> {
    const passwordHash = await hashPassword(password);
    try {
      const user = await this.prisma.user.create({
        data: { name, email, passwordHash },
      });
      return await this.open(user.id);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This email already has an account. Log in instead.',
        );
      }
      throw error;
    }
  }

  async login({ email, password }: LoginDto): Promise<string> {
    this.logins.takeOrFail(email);
    const user = await this.prisma.user.findUnique({ where: { email } });
    const matches = await checkPassword(
      password,
      user?.passwordHash ?? (await this.nobody),
    );
    if (!user || !matches) {
      throw new UnauthorizedException(
        'Email or password doesn’t match. Try again.',
      );
    }
    this.logins.clear(email);
    // Only after the right password, so strangers do not learn about it
    if (user.blockedAt) {
      throw new ForbiddenException('This account is blocked.');
    }
    return this.open(user.id);
  }

  async logout(token: unknown): Promise<void> {
    if (typeof token !== 'string') return;
    await this.prisma.session.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }

  /** Never tells whether the account exists. */
  async forgot(email: string): Promise<void> {
    if (!this.letters.take(email)) return;
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return;
    const token = newToken();
    await this.prisma.passwordReset.create({
      data: {
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + HOUR),
      },
    });
    // Not awaited: the time of the answer would give the account away.
    this.mail
      .sendPasswordLink(user.email, token)
      .catch((error) => this.logger.error('The email was not sent', error));
  }

  /** The open session of this cookie together with its user. */
  async findSession(token: unknown) {
    if (typeof token !== 'string') return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!session || session.user.blockedAt) return null;
    return session.expiresAt >= new Date() ? session : null;
  }

  /** The link works once; every open session ends with the old password. */
  async reset({ token, password }: ResetDto): Promise<void> {
    const where = {
      tokenHash: hashToken(token),
      expiresAt: { gt: new Date() },
    };
    const link = await this.prisma.passwordReset.findFirst({ where });
    if (!link) throw this.deadLink();
    const passwordHash = await hashPassword(password);
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.passwordReset.deleteMany({ where });
      if (!count) throw this.deadLink();
      const { userId } = link;
      await tx.passwordReset.deleteMany({ where: { userId } });
      await tx.session.deleteMany({ where: { userId } });
      const user = await tx.user.update({
        where: { id: userId },
        data: { passwordHash },
      });
      this.logins.clear(user.email);
    });
  }

  private deadLink() {
    return new BadRequestException(
      'This link no longer works. Ask for a new one.',
    );
  }

  private async open(userId: string): Promise<string> {
    const token = newToken();
    await this.prisma.session.create({
      data: {
        tokenHash: hashToken(token),
        userId,
        expiresAt: new Date(Date.now() + SESSION_MS),
      },
    });
    return token;
  }
}
