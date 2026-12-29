import { Logger } from '@nestjs/common';
import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { PeriodicWorkerService } from './periodic-worker.service';

class TestPeriodicWorker extends PeriodicWorkerService {
  constructor(
    private readonly job: () => Promise<void>,
    appSettings = appSettingsWith(),
    intervalMs = 60_000,
  ) {
    super(appSettings, intervalMs);
  }

  protected startMessage(): string {
    return 'Starting test worker';
  }

  protected failureMessage(): string {
    return 'Test worker failed';
  }

  protected runOnce(): Promise<void> {
    return this.job();
  }
}

describe('PeriodicWorkerService', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('runs immediately on start and repeats on the configured interval until destroyed', async () => {
    const job = jest.fn().mockResolvedValue(undefined);
    const worker = new TestPeriodicWorker(job, appSettingsWith(), 10_000);

    await worker.start();
    expect(job).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(10_000);
    expect(job).toHaveBeenCalledTimes(2);

    await worker.onModuleDestroy();
    await jest.advanceTimersByTimeAsync(30_000);
    expect(job).toHaveBeenCalledTimes(2);
  });

  it('skips overlapping ticks and waits for the active run on shutdown', async () => {
    let finish: () => void = () => undefined;
    const job = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const worker = new TestPeriodicWorker(job, appSettingsWith(), 10_000);

    const starting = worker.start();
    await jest.advanceTimersByTimeAsync(0);
    expect(job).toHaveBeenCalledTimes(1);

    const stopping = worker.onModuleDestroy();
    finish();
    await starting;
    await stopping;

    await jest.advanceTimersByTimeAsync(10_000);
    expect(job).toHaveBeenCalledTimes(1);
  });

  it('pauses during read-only maintenance and logs Error and non-Error failures', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const maintenanceJob = jest.fn().mockResolvedValue(undefined);
    const paused = new TestPeriodicWorker(maintenanceJob, appSettingsWith({ maintenance: { message: 'Paused' } }), 10_000);
    await paused.start();
    expect(maintenanceJob).not.toHaveBeenCalled();
    await paused.onModuleDestroy();

    const failingJob = jest.fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockRejectedValueOnce('string-failure')
      .mockResolvedValue(undefined);
    const worker = new TestPeriodicWorker(failingJob, appSettingsWith(), 10_000);
    await worker.start();
    expect(errorSpy).toHaveBeenCalledWith('Test worker failed', expect.stringContaining('boom'));

    await jest.advanceTimersByTimeAsync(10_000);
    expect(errorSpy).toHaveBeenCalledWith('Test worker failed', undefined);

    await jest.advanceTimersByTimeAsync(10_000);
    expect(failingJob).toHaveBeenCalledTimes(3);
    await worker.onModuleDestroy();
  });
});
