import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { CookieOptions, Request, Response } from 'express';
import { ApiErrors } from '../../common/api-docs';
import { Public, SESSION_COOKIE } from '../../common/auth';
import {
  ForgotDto,
  LoginDto,
  RegisterDto,
  ResetDto,
  SessionDto,
} from './auth.dto';
import { AuthService, SESSION_MS } from './auth.service';

const cookie = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('session')
  @ApiOperation({ summary: 'Whether the visitor is logged in' })
  @ApiOkResponse({ type: SessionDto })
  async session(@Req() req: Request): Promise<SessionDto> {
    const session = await this.auth.findSession(
      (req.cookies as Record<string, unknown>)[SESSION_COOKIE],
    );
    return { loggedIn: !!session, isAdmin: !!session?.user.isAdmin };
  }

  @Post('register')
  @HttpCode(204)
  @ApiOperation({ summary: 'Create an account and log in' })
  @ApiNoContentResponse({ description: 'The session is in a cookie' })
  @ApiErrors(400, 409)
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    this.remember(res, await this.auth.register(dto));
  }

  @Post('login')
  @HttpCode(204)
  @ApiOperation({ summary: 'Log in' })
  @ApiNoContentResponse({ description: 'The session is in a cookie' })
  @ApiErrors(400, 401, 403, 429)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    this.remember(res, await this.auth.login(dto));
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'End this session' })
  @ApiNoContentResponse()
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(
      (req.cookies as Record<string, unknown>)[SESSION_COOKIE],
    );
    res.clearCookie(SESSION_COOKIE, cookie());
  }

  @Post('forgot')
  @HttpCode(204)
  @ApiOperation({ summary: 'Send a link for a new password' })
  @ApiNoContentResponse({
    description: 'The same answer whether the account exists or not',
  })
  @ApiErrors(400)
  forgot(@Body() { email }: ForgotDto): Promise<void> {
    return this.auth.forgot(email);
  }

  @Post('reset')
  @HttpCode(204)
  @ApiOperation({ summary: 'Save a new password by the link' })
  @ApiNoContentResponse()
  @ApiErrors(400)
  reset(@Body() dto: ResetDto): Promise<void> {
    return this.auth.reset(dto);
  }

  private remember(res: Response, token: string): void {
    res.cookie(SESSION_COOKIE, token, { ...cookie(), maxAge: SESSION_MS });
  }
}
