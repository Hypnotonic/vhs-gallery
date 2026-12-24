import { Module } from '@nestjs/common';
import { TapesModule } from '../tapes/tapes.module';
import { SongsController } from './songs.controller';
import { SongsService } from './songs.service';

@Module({
  imports: [TapesModule],
  controllers: [SongsController],
  providers: [SongsService],
})
export class SongsModule {}
