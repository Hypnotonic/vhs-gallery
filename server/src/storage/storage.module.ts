import { Global, Module } from '@nestjs/common';
import { SpaceService } from './space.service';
import { StorageService } from './storage.service';

@Global()
@Module({
  providers: [StorageService, SpaceService],
  exports: [StorageService, SpaceService],
})
export class StorageModule {}
