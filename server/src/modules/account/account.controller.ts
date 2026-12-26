import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { User } from '../../../generated/prisma/client';
import { ApiErrors, ErrorDto } from '../../common/api-docs';
import { CurrentUser, type AuthRequest } from '../../common/auth';
import {
  AccountDto,
  ChangePasswordDto,
  ChooseKeeperDto,
  UpdateAccountDto,
} from './account.dto';
import { AccountService } from './account.service';

@ApiTags('account')
@Controller('account')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get()
  @ApiOperation({ summary: 'Who is logged in, and how much space is taken' })
  @ApiOkResponse({ type: AccountDto })
  @ApiErrors(401)
  find(@CurrentUser() user: User): Promise<AccountDto> {
    return this.account.find(user);
  }

  @Patch()
  @ApiOperation({ summary: 'Change the name, the email or the look' })
  @ApiOkResponse({ type: AccountDto })
  @ApiErrors(400, 401, 409)
  update(
    @CurrentUser() user: User,
    @Body() dto: UpdateAccountDto,
  ): Promise<AccountDto> {
    return this.account.update(user, dto);
  }

  @Post('keeper')
  @HttpCode(200)
  @ApiOperation({ summary: 'Choose where files are kept, once and for all' })
  @ApiOkResponse({ type: AccountDto })
  @ApiErrors(400, 401, 409)
  chooseKeeper(
    @CurrentUser() user: User,
    @Body() { keeper }: ChooseKeeperDto,
  ): Promise<AccountDto> {
    return this.account.chooseKeeper(user, keeper);
  }

  @Post('password')
  @HttpCode(204)
  @ApiOperation({ summary: 'Change the password and log out other devices' })
  @ApiNoContentResponse()
  @ApiForbiddenResponse({
    type: ErrorDto,
    description: 'The current password is wrong',
  })
  @ApiErrors(400, 401, 429)
  changePassword(
    @Req() { user, session }: AuthRequest,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    return this.account.changePassword(user, session, dto);
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete the account with every tape, for good' })
  @ApiNoContentResponse()
  @ApiErrors(401)
  remove(@CurrentUser() user: User): Promise<void> {
    return this.account.remove(user);
  }
}
