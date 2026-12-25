import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrors } from '../../common/api-docs';
import { LetterDto, MembersDto, UpdateMemberDto } from './admin.dto';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';

@ApiTags('admin')
@UseGuards(AdminGuard)
@Controller('admin/members')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get()
  @ApiOperation({ summary: 'Everybody who has an account' })
  @ApiOkResponse({ type: MembersDto })
  @ApiErrors(401, 403)
  members(): Promise<MembersDto> {
    return this.admin.findAll();
  }

  @Patch(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Block, unblock or give another amount of space' })
  @ApiNoContentResponse()
  @ApiErrors(400, 401, 403, 404)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMemberDto,
  ): Promise<void> {
    return this.admin.update(id, dto);
  }

  @Post(':id/letter')
  @HttpCode(204)
  @ApiOperation({ summary: 'Send an email to this person' })
  @ApiNoContentResponse()
  @ApiErrors(400, 401, 403, 404, 422)
  write(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: LetterDto,
  ): Promise<void> {
    return this.admin.write(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete the account with every tape, for good' })
  @ApiNoContentResponse()
  @ApiErrors(401, 403, 404)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.admin.remove(id);
  }
}
