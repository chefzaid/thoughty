import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/database/entities';
import { AiModule } from '@/modules/ai/ai.module';
import { AdminGuard } from '@/modules/moderation/admin.guard';
import { AdminAiAccessService } from './admin-ai-access.service';
import { AdminAiController } from './admin-ai.controller';
import { AdminAiModelsService } from './admin-ai-models.service';
import { AdminAiUsageService } from './admin-ai-usage.service';

/** The Admin area besides moderation: each AI task's model, AI usage, and AI access per writer. */
@Module({
  imports: [TypeOrmModule.forFeature([User]), AiModule],
  controllers: [AdminAiController],
  providers: [AdminGuard, AdminAiModelsService, AdminAiUsageService, AdminAiAccessService],
})
export class AdminModule {}
