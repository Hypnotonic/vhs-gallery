import { Module } from '@nestjs/common';
import { TapesModule } from '../tapes/tapes.module';
import { PhotosController } from './photos.controller';
import { PhotosService } from './photos.service';

@Module({
  imports: [TapesModule],
  controllers: [PhotosController],
  providers: [PhotosService],
})
export class PhotosModule {}
