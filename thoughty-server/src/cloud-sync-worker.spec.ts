async function flushBootstrap(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('cloud-sync-worker bootstrap', () => {
  const originalExit = process.exit;

  afterEach(() => {
    jest.resetModules();
    jest.restoreAllMocks();
    process.exit = originalExit;
  });

  it('starts the worker and registers shutdown handlers', async () => {
    const handlers: Record<string, () => void> = {};
    const logger = { log: jest.fn(), error: jest.fn() };
    const start = jest.fn().mockResolvedValue(undefined);
    const close = jest.fn().mockResolvedValue(undefined);
    const app = { close, get: jest.fn().mockReturnValue({ start }) };
    const createApplicationContext = jest.fn().mockResolvedValue(app);
    const FakeAppModule = class {};
    const FakeWorkerService = class {};
    const FakeMemoirWorkerService = class {};
    const FakeOnThisDayWorkerService = class {};
    const FakeMonthlyRecapWorkerService = class {};
    const FakeWritingReminderWorkerService = class {};
    const FakeYearReviewWorkerService = class {};
    const FakeLifeCheckInWorkerService = class {};
    const FakeLifeLogRepeatsWorkerService = class {};
    const FakeTimeCapsuleWorkerService = class {};
    const FakeRecycleBinWorkerService = class {};
    const FakeAccountPurgeWorkerService = class {};
    const FakeModerationWorkerService = class {};

    jest.spyOn(process, 'once').mockImplementation(((signal: string, handler: () => void) => {
      handlers[signal] = handler;
      return process;
    }) as never);
    process.exit = jest.fn() as never;

    jest.doMock('@nestjs/core', () => ({ NestFactory: { createApplicationContext } }));
    jest.doMock('./app.module', () => ({ AppModule: FakeAppModule }));
    jest.doMock('./common', () => ({ JsonLogger: jest.fn(() => logger) }));
    jest.doMock('./modules/cloud-sync/cloud-sync-worker.service', () => ({ CloudSyncWorkerService: FakeWorkerService }));
    jest.doMock('./modules/memoir/memoir-delivery-worker.service', () => ({
      MemoirDeliveryWorkerService: FakeMemoirWorkerService,
    }));
    jest.doMock('./modules/on-this-day-email/on-this-day-delivery-worker.service', () => ({
      OnThisDayDeliveryWorkerService: FakeOnThisDayWorkerService,
    }));
    jest.doMock('./modules/monthly-recap-email/monthly-recap-delivery-worker.service', () => ({
      MonthlyRecapDeliveryWorkerService: FakeMonthlyRecapWorkerService,
    }));
    jest.doMock('./modules/writing-reminder-email/writing-reminder-delivery-worker.service', () => ({
      WritingReminderDeliveryWorkerService: FakeWritingReminderWorkerService,
    }));
    jest.doMock('./modules/year-review-email/year-review-delivery-worker.service', () => ({
      YearReviewDeliveryWorkerService: FakeYearReviewWorkerService,
    }));
    jest.doMock('./modules/life-check-in-reminder/life-check-in-reminder-worker.service', () => ({
      LifeCheckInReminderWorkerService: FakeLifeCheckInWorkerService,
    }));
    jest.doMock('./modules/life/life-log-repeats-worker.service', () => ({
      LifeLogRepeatsWorkerService: FakeLifeLogRepeatsWorkerService,
    }));
    jest.doMock('./modules/time-capsules/time-capsule-delivery-worker.service', () => ({
      TimeCapsuleDeliveryWorkerService: FakeTimeCapsuleWorkerService,
    }));
    jest.doMock('./modules/recycle-bin/recycle-bin-purge-worker.service', () => ({
      RecycleBinPurgeWorkerService: FakeRecycleBinWorkerService,
    }));
    jest.doMock('./modules/account-purge/account-purge-worker.service', () => ({
      AccountPurgeWorkerService: FakeAccountPurgeWorkerService,
    }));
    jest.doMock('./modules/moderation/moderation-worker.service', () => ({
      ModerationWorkerService: FakeModerationWorkerService,
    }));

    await import('./cloud-sync-worker');
    await flushBootstrap();
    await flushBootstrap();
    await flushBootstrap();
    await flushBootstrap();

    expect(createApplicationContext).toHaveBeenCalledWith(FakeAppModule, {
      logger,
    });
    expect(app.get).toHaveBeenCalledWith(FakeWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeMemoirWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeOnThisDayWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeMonthlyRecapWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeWritingReminderWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeYearReviewWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeLifeCheckInWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeLifeLogRepeatsWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeTimeCapsuleWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeRecycleBinWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeAccountPurgeWorkerService);
    expect(app.get).toHaveBeenCalledWith(FakeModerationWorkerService);
    expect(start).toHaveBeenCalledTimes(12);
    expect(typeof handlers.SIGINT).toBe('function');
    expect(typeof handlers.SIGTERM).toBe('function');

    handlers.SIGINT();
    await flushBootstrap();

    expect(logger.log).toHaveBeenCalledWith('Received SIGINT, shutting down cloud sync worker');
    expect(close).toHaveBeenCalled();
    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('logs startup failures and exits with code 1', async () => {
    const logger = { log: jest.fn(), error: jest.fn() };
    const createApplicationContext = jest.fn().mockRejectedValue(new Error('boom'));

    process.exit = jest.fn() as never;

    jest.doMock('@nestjs/core', () => ({ NestFactory: { createApplicationContext } }));
    jest.doMock('./app.module', () => ({ AppModule: class {} }));
    jest.doMock('./common', () => ({ JsonLogger: jest.fn(() => logger) }));
    jest.doMock('./modules/cloud-sync/cloud-sync-worker.service', () => ({ CloudSyncWorkerService: class {} }));
    jest.doMock('./modules/memoir/memoir-delivery-worker.service', () => ({ MemoirDeliveryWorkerService: class {} }));
    jest.doMock('./modules/on-this-day-email/on-this-day-delivery-worker.service', () => ({
      OnThisDayDeliveryWorkerService: class {},
    }));
    jest.doMock('./modules/monthly-recap-email/monthly-recap-delivery-worker.service', () => ({
      MonthlyRecapDeliveryWorkerService: class {},
    }));
    jest.doMock('./modules/writing-reminder-email/writing-reminder-delivery-worker.service', () => ({
      WritingReminderDeliveryWorkerService: class {},
    }));
    jest.doMock('./modules/year-review-email/year-review-delivery-worker.service', () => ({
      YearReviewDeliveryWorkerService: class {},
    }));
    jest.doMock('./modules/life-check-in-reminder/life-check-in-reminder-worker.service', () => ({
      LifeCheckInReminderWorkerService: class {},
    }));
    jest.doMock('./modules/life/life-log-repeats-worker.service', () => ({ LifeLogRepeatsWorkerService: class {} }));
    jest.doMock('./modules/time-capsules/time-capsule-delivery-worker.service', () => ({
      TimeCapsuleDeliveryWorkerService: class {},
    }));
    jest.doMock('./modules/recycle-bin/recycle-bin-purge-worker.service', () => ({ RecycleBinPurgeWorkerService: class {} }));
    jest.doMock('./modules/account-purge/account-purge-worker.service', () => ({ AccountPurgeWorkerService: class {} }));
    jest.doMock('./modules/moderation/moderation-worker.service', () => ({ ModerationWorkerService: class {} }));

    await import('./cloud-sync-worker');
    await flushBootstrap();

    expect(logger.error).toHaveBeenCalledWith('Failed to start cloud sync worker', expect.any(String));
    expect(process.exit).toHaveBeenCalledWith(1);
  });
});
