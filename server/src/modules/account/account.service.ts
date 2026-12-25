import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Prisma, type User } from '../../../generated/prisma/client';
import { Attempts } from '../../common/attempts';
import { checkPassword, hashPassword } from '../../common/secrets';
import { PrismaService } from '../../prisma/prisma.service';
import { SpaceService } from '../../storage/space.service';
import { StorageService } from '../../storage/storage.service';
import { AccountDto, ChangePasswordDto, UpdateAccountDto } from './account.dto';

@Injectable()
export class AccountService {
  private readonly tries = new Attempts(10, 15);

  constructor(
    private readonly prisma: PrismaService,
    private readonly space: SpaceService,
    private readonly storage: StorageService,
  ) {}

  async find(user: User): Promise<AccountDto> {
    const { id, name, email, look } = user;
    const used = await this.space.used(id);
    return { name, email, look, used, limit: this.space.limitOf(user) };
  }

  async update({ id }: User, data: UpdateAccountDto): Promise<AccountDto> {
    try {
      const user = await this.prisma.user.update({ where: { id }, data });
      return await this.find(user);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Another account uses this email.');
      }
      throw error;
    }
  }

  /** The other devices have to log in again. */
  async changePassword(
    user: User,
    session: string,
    { current, password }: ChangePasswordDto,
  ): Promise<void> {
    this.tries.takeOrFail(user.id);
    if (!(await checkPassword(current, user.passwordHash))) {
      throw new ForbiddenException('This is not your current password.');
    }
    this.tries.clear(user.id);
    const passwordHash = await hashPassword(password);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      this.prisma.session.deleteMany({
        where: { userId: user.id, tokenHash: { not: session } },
      }),
      this.prisma.passwordReset.deleteMany({ where: { userId: user.id } }),
    ]);
  }

  async remove({ id }: Pick<User, 'id'>): Promise<void> {
    const where = { tape: { userId: id } };
    const select = { id: true };
    const [photos, songs] = await Promise.all([
      this.prisma.photo.findMany({ where, select }),
      this.prisma.song.findMany({ where, select }),
    ]);
    await this.prisma.user.delete({ where: { id } });
    for (const photo of photos) await this.storage.remove(`photos/${photo.id}`);
    for (const song of songs) await this.storage.remove(`songs/${song.id}`);
  }
}
