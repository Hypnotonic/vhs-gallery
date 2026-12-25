import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from './common/common.module';
import { AccountModule } from './modules/account/account.module';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { CleanupModule } from './modules/cleanup/cleanup.module';
import { HealthModule } from './modules/health/health.module';
import { PhotosModule } from './modules/photos/photos.module';
import { SongsModule } from './modules/songs/songs.module';
import { TapesModule } from './modules/tapes/tapes.module';
import { PrismaModule } from './prisma/prisma.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    StorageModule,
    CommonModule,

    AuthModule,
    AccountModule,
    AdminModule,
    CleanupModule,
    HealthModule,
    PhotosModule,
    SongsModule,
    TapesModule,
  ],
})
export class AppModule {}
