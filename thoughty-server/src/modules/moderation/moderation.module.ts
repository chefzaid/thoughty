import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Entry, EntryReport, User } from '@/database/entities';
import { AdminGuard } from './admin.guard';
import { AdminModerationController } from './admin-moderation.controller';
import { AdminModerationService } from './admin-moderation.service';
import { ModerationQueueService } from './moderation-queue.service';
import { ModerationWorkerService } from './moderation-worker.service';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

/** Reporting shared entries, the AI pre-check, the admins' queue and decisions, and the deadline worker. */
@Module({
  imports: [TypeOrmModule.forFeature([Entry, EntryReport, User])],
  controllers: [ReportsController, AdminModerationController],
  providers: [ReportsService, AdminModerationService, AdminGuard, ModerationQueueService, ModerationWorkerService],
  exports: [ModerationWorkerService],
})
export class ModerationModule {}
