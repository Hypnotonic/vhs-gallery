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
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { User } from '../../../generated/prisma/client';
import { ApiErrors } from '../../common/api-docs';
import { CurrentUser } from '../../common/auth';
import { CreateTapeDto, TapeDto, UpdateTapeDto } from './tapes.dto';
import { TapesService } from './tapes.service';

@ApiTags('tapes')
@Controller('tapes')
export class TapesController {
  constructor(private readonly tapes: TapesService) {}

  @Get()
  @ApiOperation({ summary: 'The whole shelf, newest first' })
  @ApiOkResponse({ type: [TapeDto] })
  @ApiErrors(401)
  findAll(@CurrentUser() user: User): Promise<TapeDto[]> {
    return this.tapes.findAll(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Put a new tape on the shelf' })
  @ApiCreatedResponse({ type: TapeDto })
  @ApiErrors(400, 401)
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateTapeDto,
  ): Promise<TapeDto> {
    return this.tapes.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit the label' })
  @ApiOkResponse({ type: TapeDto })
  @ApiErrors(400, 401, 404)
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTapeDto,
  ): Promise<TapeDto> {
    return this.tapes.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Take a tape off the shelf' })
  @ApiNoContentResponse({ description: 'It can be restored for an hour' })
  @ApiErrors(401, 404)
  remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.tapes.remove(user.id, id);
  }

  @Post(':id/restore')
  @HttpCode(200)
  @ApiOperation({ summary: 'Put a deleted tape back' })
  @ApiOkResponse({ type: TapeDto })
  @ApiErrors(401, 404)
  restore(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TapeDto> {
    return this.tapes.restore(user.id, id);
  }
}
