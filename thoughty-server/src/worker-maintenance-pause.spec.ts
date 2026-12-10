import { appSettingsWith } from './common/app-settings/app-settings.test-helpers';
import { featureFlagsWith } from './common/feature-flags/feature-flags.test-helpers';
import { AccountPurgeWorkerService } from './modules/account-purge/account-purge-worker.service';
import { CloudSyncWorkerService } from './modules/cloud-sync/cloud-sync-worker.service';
import { MemoirDeliveryWorkerService } from './modules/memoir/memoir-delivery-worker.service';
import { ModerationWorkerService } from './modules/moderation/moderation-worker.service';
import { MonthlyRecapDeliveryWorkerService } from './modules/monthly-recap-email/monthly-recap-delivery-worker.service';
import { OnThisDayDeliveryWorkerService } from './modules/on-this-day-email/on-this-day-delivery-worker.service';
import { RecycleBinPurgeWorkerService } from './modules/recycle-bin/recycle-bin-purge-worker.service';
import { TimeCapsuleDeliveryWorkerService } from './modules/time-capsules/time-capsule-delivery-worker.service';
import { WritingReminderDeliveryWorkerService } from './modules/writing-reminder-email/writing-reminder-delivery-worker.service';
import { YearReviewDeliveryWorkerService } from './modules/year-review-email/year-review-delivery-worker.service';
import { LifeCheckInReminderWorkerService } from './modules/life-check-in-reminder/life-check-in-reminder-worker.service';
import { LifeLogRepeatsWorkerService } from './modules/life/life-log-repeats-worker.service';
import type { AppSettingsService } from './common/app-settings/app-settings.service';

interface Worker {
  start(): Promise<void>;
  onModuleDestroy(): Promise<void>;
}

/** Every job of the background worker, each over services that count their calls. */
function workers(settings: AppSettingsService) {
  const calls = jest.fn().mockResolvedValue(0);
  const delivery = { deliverDue: calls };
  const built: Worker[] = [
    new OnThisDayDeliveryWorkerService(delivery as never, settings),
    new MonthlyRecapDeliveryWorkerService(delivery as never, settings),
    new YearReviewDeliveryWorkerService(delivery as never, settings),
    new LifeCheckInReminderWorkerService(delivery as never, settings),
    new TimeCapsuleDeliveryWorkerService(delivery as never, settings),
    new WritingReminderDeliveryWorkerService(delivery as never, delivery as never, settings),
    new MemoirDeliveryWorkerService({ deliverDueQuestions: calls } as never, settings),
    new RecycleBinPurgeWorkerService({ purgeExpired: calls } as never, settings),
    new LifeLogRepeatsWorkerService({ fillDue: calls } as never, settings),
    new ModerationWorkerService({ precheckPending: calls, hideOverdue: jest.fn(async () => { await calls(); return { hidden: 0 }; }) } as never, settings),
    new AccountPurgeWorkerService(
      { purgeExpiredSignUps: calls, purgeExpiredSessions: calls, purgeExpired: jest.fn(async () => { await calls(); return { purgedUserIds: [], failedUserIds: [] }; }), purgeAfterDays: 30 } as never,
      { purgeExpired: calls } as never,
      settings,
    ),
    new CloudSyncWorkerService(
      { enqueueDueSyncJobs: calls, recoverStaleJobs: calls, processAvailableJobs: calls, stop: jest.fn() } as never,
      featureFlagsWith(),
      settings,
    ),
  ];
  return { built, calls };
}

describe('the background worker during read-only maintenance', () => {
  beforeEach(() => jest.useFakeTimers());

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function runOnce(settings: AppSettingsService) {
    const { built, calls } = workers(settings);
    for (const worker of built) await worker.start();
    await jest.advanceTimersByTimeAsync(0);
    for (const worker of built) await worker.onModuleDestroy();
    return calls;
  }

  it('sends no email or push and changes nothing while maintenance is on', async () => {
    const calls = await runOnce(appSettingsWith({ maintenance: { message: null } }));
    expect(calls).not.toHaveBeenCalled();
  });

  it('runs every job while the app is writable', async () => {
    const calls = await runOnce(appSettingsWith());
    // Four emails and the writing reminder's two, memoir, recycle bin, repeating log items, moderation twice, purges thrice, cloud sync thrice
    expect(calls).toHaveBeenCalledTimes(19);
  });
});
