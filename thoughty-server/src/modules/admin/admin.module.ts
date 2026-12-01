import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/database/entities';
import { AiModule } from '@/modules/ai/ai.module';
import { AdminGuard } from '@/modules/moderation/admin.guard';
import { AdminAiAccessService } from './admin-ai-access.service';
import { AdminAiController } from './admin-ai.controller';
import { AdminAiModelsService } from './admin-ai-models.service';
import { AdminAiUsageService } from './admin-ai-usage.service';
import { AdminAppSettingsService } from './admin-app-settings.service';
import { AdminSettingsController } from './admin-settings.controller';

/**
 * The Admin area besides moderation: each AI task's model, AI usage, and AI access per writer; and the app-wide
 * settings (the announcement, read-only maintenance and the limits).
 */
@Module({
  imports: [TypeOrmModule.forFeature([User]), AiModule],
  controllers: [AdminAiController, AdminSettingsController],
  providers: [AdminGuard, AdminAiModelsService, AdminAiUsageService, AdminAiAccessService, AdminAppSettingsService],
})
export class AdminModule {}
