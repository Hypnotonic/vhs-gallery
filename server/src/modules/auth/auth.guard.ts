import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthRequest, IS_PUBLIC, SESSION_COOKIE } from '../../common/auth';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const session = await this.auth.findSession(
      (request.cookies as Record<string, unknown>)[SESSION_COOKIE],
    );
    if (!session) {
      throw new UnauthorizedException();
    }
    request.user = session.user;
    request.session = session.tokenHash;
    return true;
  }
}
