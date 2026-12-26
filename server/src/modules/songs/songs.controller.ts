import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { User } from '../../../generated/prisma/client';
import { ApiErrors } from '../../common/api-docs';
import { CurrentUser } from '../../common/auth';
import { TapeDto } from '../tapes/tapes.dto';
import {
  LocalSongDto,
  MAX_BYTES,
  PlaylistDto,
  SongDto,
  UploadSongDto,
} from './songs.dto';
import { SongsService } from './songs.service';

@ApiTags('songs')
@Controller()
export class SongsController {
  constructor(private readonly songs: SongsService) {}

  @Post('tapes/:tapeId/songs')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BYTES } }))
  @ApiOperation({ summary: 'Upload a song; it plays once it is on the list' })
  @ApiConsumes('multipart/form-data')
  @ApiCreatedResponse({ type: SongDto })
  @ApiErrors(400, 401, 404, 409, 413)
  add(
    @CurrentUser() user: User,
    @Param('tapeId', ParseUUIDPipe) tapeId: string,
    @Body() dto: UploadSongDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<SongDto> {
    return this.songs.add(user.id, tapeId, dto, file);
  }

  @Post('tapes/:tapeId/songs/local')
  @ApiOperation({ summary: 'Add a song whose file stays on the device' })
  @ApiCreatedResponse({ type: SongDto })
  @ApiErrors(400, 401, 404, 409, 413)
  addLocal(
    @CurrentUser() user: User,
    @Param('tapeId', ParseUUIDPipe) tapeId: string,
    @Body() dto: LocalSongDto,
  ): Promise<SongDto> {
    return this.songs.addLocal(user.id, tapeId, dto);
  }

  @Put('tapes/:tapeId/playlist')
  @ApiOperation({ summary: 'Save the songs of a tape and their order' })
  @ApiOkResponse({ type: TapeDto })
  @ApiErrors(400, 401, 404)
  savePlaylist(
    @CurrentUser() user: User,
    @Param('tapeId', ParseUUIDPipe) tapeId: string,
    @Body() dto: PlaylistDto,
  ): Promise<TapeDto> {
    return this.songs.savePlaylist(user.id, tapeId, dto);
  }

  @Get('songs/:id')
  @ApiOperation({ summary: 'The sound itself, whole or in parts' })
  @ApiProduces('audio/*')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiErrors(400, 401, 404)
  send(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ): Promise<void> {
    return this.songs.send(user.id, id, res);
  }
}
