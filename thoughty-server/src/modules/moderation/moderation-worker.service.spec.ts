import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { Logger } from '@nestjs/common';
import { MODERATION_SCAN_INTERVAL_MS, ModerationWorkerService } from './moderation-worker.service';

describe('ModerationWorkerService', () => {
  beforeEach(() => jest.useFakeTimers());

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const queueWith = () => ({
    precheckPending: jest.fn().mockResolvedValue(0),
    hideOverdue: jest.fn().mockResolvedValue({ settled: 0, hidden: 0 }),
  });

  it('runs the queue on start and then every minute until shut down', async () => {
    const queue = queueWith();
    const worker = new ModerationWorkerService(queue as never, appSettingsWith());

    await worker.start();
    expect(queue.precheckPending).toHaveBeenCalledTimes(1);
    expect(queue.hideOverdue).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(MODERATION_SCAN_INTERVAL_MS);
    expect(queue.precheckPending).toHaveBeenCalledTimes(2);

    await worker.onModuleDestroy();
    await jest.advanceTimersByTimeAsync(MODERATION_SCAN_INTERVAL_MS * 3);
    expect(queue.precheckPending).toHaveBeenCalledTimes(2);
  });

  it('never overlaps runs and waits for the current one when shutting down', async () => {
    let finish: () => void = () => undefined;
    const queue = queueWith();
    queue.precheckPending.mockImplementation(() => new Promise<number>((resolve) => { finish = () => resolve(0); }));
    const worker = new ModerationWorkerService(queue as never, appSettingsWith());

    const starting = worker.start();
    await jest.advanceTimersByTimeAsync(0);
    const stopping = worker.onModuleDestroy();
    finish();
    await starting;
    await stopping;
    await jest.advanceTimersByTimeAsync(MODERATION_SCAN_INTERVAL_MS);
    expect(queue.precheckPending).toHaveBeenCalledTimes(1);
  });

  it('logs what a run did, and a failed run, then tries again', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const queue = queueWith();
    queue.precheckPending.mockResolvedValueOnce(3).mockRejectedValueOnce(new Error('database down'));
    queue.hideOverdue.mockResolvedValueOnce({ settled: 2, hidden: 1 });
    const worker = new ModerationWorkerService(queue as never, appSettingsWith());

    await worker.start();
    expect(log).toHaveBeenCalledWith('Pre-checked 3 reports');
    expect(log).toHaveBeenCalledWith('Hid 1 entries still shared after their deadline');

    await jest.advanceTimersByTimeAsync(MODERATION_SCAN_INTERVAL_MS);
    expect(error).toHaveBeenCalledWith('Moderation queue run failed', expect.stringContaining('database down'));
    await jest.advanceTimersByTimeAsync(MODERATION_SCAN_INTERVAL_MS);
    expect(queue.precheckPending).toHaveBeenCalledTimes(3);
    await worker.onModuleDestroy();
  });
});
