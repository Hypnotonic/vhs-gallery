import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '../../generated/prisma/client';

export const SESSION_COOKIE = 'vhs_session';

export interface AuthRequest extends Request {
  user: User;
  /** Hash of the session cookie, the key of the session in the database. */
  session: string;
}

export const IS_PUBLIC = 'isPublic';
/** Opens an endpoint to everybody; without it a session is required. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): User =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);
