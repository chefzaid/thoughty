import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { CloudSyncWorkerService } from './cloud-sync-worker.service';

/** Lets the timer's work run past its feature flag and maintenance checks. */
async function flushMicrotasks(): Promise<void> {
  for (let tick = 0; tick < 30; tick++) await Promise.resolve();
}

describe('CloudSyncWorkerService', () => {
  let service: CloudSyncWorkerService;
  let cloudSyncQueueService: {
    enqueueDueSyncJobs: jest.Mock;
    processAvailableJobs: jest.Mock;
    recoverStaleJobs: jest.Mock;
    stop: jest.Mock;
  };

  beforeEach(() => {
    jest.useFakeTimers();
    cloudSyncQueueService = {
      enqueueDueSyncJobs: jest.fn().mockResolvedValue(undefined),
      processAvailableJobs: jest.fn().mockResolvedValue(undefined),
      recoverStaleJobs: jest.fn().mockResolvedValue(undefined),
      stop: jest.fn(),
    };

    service = new CloudSyncWorkerService(cloudSyncQueueService as never, featureFlagsWith(), appSettingsWith());
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('starts immediately, logs startup, and schedules recurring work', async () => {
    const logger = {
      error: jest.fn(),
      log: jest.fn(),
    };
    Object.defineProperty(service as object, 'logger', {
      value: logger,
      configurable: true,
    });

    await service.start();

    expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Starting cloud sync worker'));
    expect(cloudSyncQueueService.enqueueDueSyncJobs).toHaveBeenCalledTimes(1);
    expect(cloudSyncQueueService.recoverStaleJobs).toHaveBeenCalledTimes(1);
    expect(cloudSyncQueueService.processAvailableJobs).toHaveBeenCalledWith(expect.any(String), 5);

    jest.advanceTimersByTime(60_000);
    await flushMicrotasks();

    expect(cloudSyncQueueService.enqueueDueSyncJobs).toHaveBeenCalledTimes(2);
    // The twelve polls of that minute fire at once, and only the first claims jobs while it runs
    expect(cloudSyncQueueService.recoverStaleJobs).toHaveBeenCalledTimes(2);

    jest.advanceTimersByTime(5_000);
    await flushMicrotasks();

    expect(cloudSyncQueueService.recoverStaleJobs).toHaveBeenCalledTimes(3);
    expect(cloudSyncQueueService.processAvailableJobs).toHaveBeenCalledTimes(3);
  });

  it('clears both timers on module destroy', async () => {
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

    await service.start();
    await service.onModuleDestroy();

    expect(clearIntervalSpy).toHaveBeenCalledTimes(2);
    expect(cloudSyncQueueService.stop).toHaveBeenCalledTimes(1);
  });

  it('stops claiming and waits for active work before shutdown completes', async () => {
    let finish!: () => void;
    cloudSyncQueueService.processAvailableJobs.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
    const start = service.start();
    for (let tick = 0; tick < 20 && !finish; tick++) await Promise.resolve();
    let closed = false;
    const close = service.onModuleDestroy().then(() => { closed = true; });
    await Promise.resolve();
    expect(cloudSyncQueueService.stop).toHaveBeenCalled();
    expect(closed).toBe(false);
    finish();
    await Promise.all([start, close]);
    jest.advanceTimersByTime(120_000);
    expect(cloudSyncQueueService.processAvailableJobs).toHaveBeenCalledTimes(1);
    expect(closed).toBe(true);
  });

  it('skips schedule scanning when a scan is already in progress', async () => {
    (service as any).scanningSchedules = true;

    await (service as any).scanSchedules();

    expect(cloudSyncQueueService.enqueueDueSyncJobs).not.toHaveBeenCalled();
  });

  it('logs schedule scan failures and clears the in-progress flag', async () => {
    const logger = {
      error: jest.fn(),
      log: jest.fn(),
    };
    const error = new Error('scan failed');
    Object.defineProperty(service as object, 'logger', {
      value: logger,
      configurable: true,
    });
    cloudSyncQueueService.enqueueDueSyncJobs.mockRejectedValue(error);

    await (service as any).scanSchedules();

    expect(logger.error).toHaveBeenCalledWith('Failed to enqueue due cloud sync jobs', error.stack);
    expect((service as any).scanningSchedules).toBe(false);
  });

  it('skips job processing when processing is already in progress', async () => {
    (service as any).processingJobs = true;

    await (service as any).processJobs();

    expect(cloudSyncQueueService.recoverStaleJobs).not.toHaveBeenCalled();
    expect(cloudSyncQueueService.processAvailableJobs).not.toHaveBeenCalled();
  });

  it('logs job processing failures and clears the in-progress flag', async () => {
    const logger = {
      error: jest.fn(),
      log: jest.fn(),
    };
    const error = new Error('process failed');
    Object.defineProperty(service as object, 'logger', {
      value: logger,
      configurable: true,
    });
    cloudSyncQueueService.recoverStaleJobs.mockRejectedValue(error);

    await (service as any).processJobs();

    expect(logger.error).toHaveBeenCalledWith('Failed to process queued cloud sync jobs', error.stack);
    expect((service as any).processingJobs).toBe(false);
  });

  it('leaves due schedules and queued jobs alone while cloud sync is switched off', async () => {
    service = new CloudSyncWorkerService(cloudSyncQueueService as never, featureFlagsWith({ cloudSync: false }), appSettingsWith());

    await (service as any).scanSchedules();
    await (service as any).processJobs();

    expect(cloudSyncQueueService.enqueueDueSyncJobs).not.toHaveBeenCalled();
    expect(cloudSyncQueueService.recoverStaleJobs).not.toHaveBeenCalled();
    expect(cloudSyncQueueService.processAvailableJobs).not.toHaveBeenCalled();
    expect((service as any).scanningSchedules).toBe(false);
    expect((service as any).processingJobs).toBe(false);
  });
});
