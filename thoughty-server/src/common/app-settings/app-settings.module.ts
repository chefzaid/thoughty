import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppSetting } from '@/database/entities';
import { AppSettingsCacheService } from './app-settings-cache.service';
import { AppSettingsService } from './app-settings.service';

/** One app settings cache for the whole API or worker process, and the service that reads what is in effect. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AppSetting])],
  providers: [AppSettingsCacheService, AppSettingsService],
  exports: [AppSettingsCacheService, AppSettingsService],
})
export class AppSettingsModule {}
