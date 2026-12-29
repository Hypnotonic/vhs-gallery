import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { User } from '../../../generated/prisma/client';
import { ApiErrors } from '../../common/api-docs';
import { CurrentUser } from '../../common/auth';
import {
  DatePhotoDto,
  LocalPhotoDto,
  MovePhotoDto,
  PhotoDto,
  UploadPhotoDto,
  WearPhotoDto,
} from './photos.dto';
import { PhotosService, type Version } from './photos.service';

const VERSIONS = ['original', 'view', 'clean', 'thumb'];
const MAX_BYTES = 25 * 1024 * 1024;

@ApiTags('photos')
@Controller()
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Post('tapes/:tapeId/photos')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'original', maxCount: 1 },
        { name: 'styled', maxCount: 1 },
      ],
      { limits: { fileSize: MAX_BYTES } },
    ),
  )
  @ApiOperation({ summary: 'Record one photo at the end of the tape' })
  @ApiConsumes('multipart/form-data')
  @ApiCreatedResponse({ type: PhotoDto })
  @ApiErrors(400, 401, 404, 409, 413)
  add(
    @CurrentUser() user: User,
    @Param('tapeId', ParseUUIDPipe) tapeId: string,
    @Body() { look, wear }: UploadPhotoDto,
    @UploadedFiles()
    files: { [name in 'original' | 'styled']?: Express.Multer.File[] },
  ): Promise<PhotoDto> {
    return this.photos.add(
      user.id,
      tapeId,
      look,
      wear,
      files.original?.[0].buffer,
      files.styled?.[0].buffer,
    );
  }

  @Post('tapes/:tapeId/photos/local')
  @ApiOperation({ summary: 'Record a photo whose files stay on the device' })
  @ApiCreatedResponse({ type: PhotoDto })
  @ApiErrors(400, 401, 404, 409, 413)
  addLocal(
    @CurrentUser() user: User,
    @Param('tapeId', ParseUUIDPipe) tapeId: string,
    @Body() dto: LocalPhotoDto,
  ): Promise<PhotoDto> {
    return this.photos.addLocal(user.id, tapeId, dto);
  }

  @Get('photos/:id/:version')
  @ApiOperation({ summary: 'The picture itself' })
  @ApiParam({ name: 'version', enum: VERSIONS })
  @ApiProduces('image/*')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiErrors(400, 401, 404)
  send(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('version', new ParseEnumPipe(VERSIONS)) version: Version,
    @Res() res: Response,
  ): Promise<void> {
    return this.photos.send(user.id, id, version, res);
  }

  @Patch('photos/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Move to another place or another tape' })
  @ApiNoContentResponse()
  @ApiErrors(400, 401, 404)
  move(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MovePhotoDto,
  ): Promise<void> {
    return this.photos.move(user.id, id, dto);
  }

  @Patch('photos/:id/date')
  @HttpCode(204)
  @ApiOperation({ summary: 'Give a photo a date of its own' })
  @ApiNoContentResponse()
  @ApiErrors(400, 401, 404)
  setDate(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { date }: DatePhotoDto,
  ): Promise<void> {
    return this.photos.setDate(user.id, id, date);
  }

  @Patch('photos/:id/wear')
  @HttpCode(204)
  @ApiOperation({ summary: 'Turn the wear of the tape up or down' })
  @ApiNoContentResponse()
  @ApiErrors(400, 401, 404)
  setWear(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { wear }: WearPhotoDto,
  ): Promise<void> {
    return this.photos.setWear(user.id, id, wear);
  }

  @Delete('photos/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a photo' })
  @ApiNoContentResponse({ description: 'It can be restored for an hour' })
  @ApiErrors(401, 404)
  remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.photos.remove(user.id, id);
  }

  @Post('photos/:id/restore')
  @HttpCode(204)
  @ApiOperation({ summary: 'Bring a deleted photo back to its place' })
  @ApiNoContentResponse()
  @ApiErrors(401, 404)
  restore(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.photos.restore(user.id, id);
  }
}
