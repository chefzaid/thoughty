import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { JsonLogger } from './common';
import { CloudSyncWorkerService } from './modules/cloud-sync/cloud-sync-worker.service';
import { MemoirDeliveryWorkerService } from './modules/memoir/memoir-delivery-worker.service';
import { OnThisDayDeliveryWorkerService } from './modules/on-this-day-email/on-this-day-delivery-worker.service';
import { MonthlyRecapDeliveryWorkerService } from './modules/monthly-recap-email/monthly-recap-delivery-worker.service';
import { WritingReminderDeliveryWorkerService } from './modules/writing-reminder-email/writing-reminder-delivery-worker.service';
import { YearReviewDeliveryWorkerService } from './modules/year-review-email/year-review-delivery-worker.service';
import { LifeCheckInReminderWorkerService } from './modules/life-check-in-reminder/life-check-in-reminder-worker.service';
import { LifeLogRepeatsWorkerService } from './modules/life/life-log-repeats-worker.service';
import { RecycleBinPurgeWorkerService } from './modules/recycle-bin/recycle-bin-purge-worker.service';
import { AccountPurgeWorkerService } from './modules/account-purge/account-purge-worker.service';
import { TimeCapsuleDeliveryWorkerService } from './modules/time-capsules/time-capsule-delivery-worker.service';
import { ModerationWorkerService } from './modules/moderation/moderation-worker.service';

const logger = new JsonLogger('CloudSyncWorkerBootstrap');

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger,
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.log(`Received ${signal}, shutting down cloud sync worker`);
    await app.close();
    process.exit(0);
  };

  process.once('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.once('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  await app.get(CloudSyncWorkerService).start();
  await app.get(MemoirDeliveryWorkerService).start();
  await app.get(OnThisDayDeliveryWorkerService).start();
  await app.get(MonthlyRecapDeliveryWorkerService).start();
  await app.get(WritingReminderDeliveryWorkerService).start();
  await app.get(YearReviewDeliveryWorkerService).start();
  await app.get(LifeCheckInReminderWorkerService).start();
  await app.get(LifeLogRepeatsWorkerService).start();
  await app.get(TimeCapsuleDeliveryWorkerService).start();
  await app.get(RecycleBinPurgeWorkerService).start();
  await app.get(AccountPurgeWorkerService).start();
  await app.get(ModerationWorkerService).start();
}

bootstrap().catch((error: unknown) => {
  logger.error('Failed to start cloud sync worker', error instanceof Error ? error.stack : undefined);
  process.exit(1);
});
