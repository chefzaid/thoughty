import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Entry, EntryReport, User } from '@/database/entities';
import { AiModule } from '@/modules/ai/ai.module';
import { AdminGuard } from './admin.guard';
import { AdminModerationController } from './admin-moderation.controller';
import { AdminModerationService } from './admin-moderation.service';
import { ModerationQueueService } from './moderation-queue.service';
import { ModerationWorkerService } from './moderation-worker.service';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { RestrictedWritersService } from './restricted-writers.service';

/**
 * Reporting shared entries, the AI pre-check, the admins' queue and decisions, lifting a suspension or a ban, and the
 * deadline worker.
 */
@Module({
  imports: [TypeOrmModule.forFeature([Entry, EntryReport, User]), AiModule],
  controllers: [ReportsController, AdminModerationController],
  providers: [
    ReportsService,
    AdminModerationService,
    RestrictedWritersService,
    AdminGuard,
    ModerationQueueService,
    ModerationWorkerService,
  ],
  exports: [ModerationWorkerService],
})
export class ModerationModule {}
