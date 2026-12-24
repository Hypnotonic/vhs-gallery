import { Module } from '@nestjs/common';
import { TapesController } from './tapes.controller';
import { TapesService } from './tapes.service';

@Module({
  controllers: [TapesController],
  providers: [TapesService],
  exports: [TapesService],
})
export class TapesModule {}
