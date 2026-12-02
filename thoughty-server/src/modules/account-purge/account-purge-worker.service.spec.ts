import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { Logger } from '@nestjs/common';
import { AccountPurgeWorkerService } from './account-purge-worker.service';

const none = { purgedUserIds: [], failedUserIds: [] };
const noActivity = () => ({ purgeExpired: jest.fn().mockResolvedValue(0) });

describe('AccountPurgeWorkerService', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('purges expired accounts on start and then every hour until shut down', async () => {
    const purge = { purgeAfterDays: 30, purgeExpiredSignUps: jest.fn().mockResolvedValue(0), purgeExpiredSessions: jest.fn().mockResolvedValue(0), purgeExpired: jest.fn().mockResolvedValue(none) };
    const worker = new AccountPurgeWorkerService(purge as never, noActivity() as never, appSettingsWith());

    await worker.start();
    expect(purge.purgeExpired).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(3_600_000);
    expect(purge.purgeExpired).toHaveBeenCalledTimes(2);

    await worker.onModuleDestroy();
    await jest.advanceTimersByTimeAsync(7_200_000);
    expect(purge.purgeExpired).toHaveBeenCalledTimes(2);
  });

  it('never overlaps runs and waits for the current one when shutting down', async () => {
    let finish: () => void = () => undefined;
    const purge = {
      purgeAfterDays: 30, purgeExpiredSignUps: jest.fn().mockResolvedValue(0), purgeExpiredSessions: jest.fn().mockResolvedValue(0),
      purgeExpired: jest.fn(() => new Promise((resolve) => { finish = () => resolve(none); })),
    };
    const worker = new AccountPurgeWorkerService(purge as never, noActivity() as never, appSettingsWith());

    const starting = worker.start();
    await jest.advanceTimersByTimeAsync(0);
    expect(purge.purgeExpired).toHaveBeenCalledTimes(1);

    const stopping = worker.onModuleDestroy();
    finish();
    await starting;
    await stopping;
    await jest.advanceTimersByTimeAsync(3_600_000);
    expect(purge.purgeExpired).toHaveBeenCalledTimes(1);
  });

  it('logs counts and user ids of purged and failed accounts only', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const purge = {
      purgeAfterDays: 30, purgeExpiredSignUps: jest.fn().mockResolvedValue(0), purgeExpiredSessions: jest.fn().mockResolvedValue(0),
      purgeExpired: jest.fn()
        .mockResolvedValueOnce({ purgedUserIds: [3, 8], failedUserIds: [5] })
        .mockResolvedValue(none),
    };
    const worker = new AccountPurgeWorkerService(purge as never, noActivity() as never, appSettingsWith());

    await worker.start();
    expect(log).toHaveBeenCalledWith('Starting deleted account purge after 30 days');
    expect(log).toHaveBeenCalledWith('Purged 2 deleted accounts: 3, 8');
    expect(warn).toHaveBeenCalledWith('Could not purge 1 deleted accounts: 5');

    log.mockClear();
    await jest.advanceTimersByTimeAsync(3_600_000);
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining('Purged'));
    await worker.onModuleDestroy();
  });

  it('logs a failed run and tries again on the next tick', async () => {
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const purge = {
      purgeAfterDays: 30, purgeExpiredSignUps: jest.fn().mockResolvedValue(0), purgeExpiredSessions: jest.fn().mockResolvedValue(0),
      purgeExpired: jest.fn().mockRejectedValueOnce(new Error('database down')).mockResolvedValue(none),
    };
    const worker = new AccountPurgeWorkerService(purge as never, noActivity() as never, appSettingsWith());

    await worker.start();
    expect(error).toHaveBeenCalledWith('Failed to purge deleted accounts', expect.stringContaining('database down'));

    await jest.advanceTimersByTimeAsync(3_600_000);
    expect(purge.purgeExpired).toHaveBeenCalledTimes(2);
    await worker.onModuleDestroy();
  });

  it('removes expired sign-up requests before each account purge and logs only their count', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const purge = {
      purgeAfterDays: 30,
      purgeExpiredSignUps: jest.fn().mockResolvedValueOnce(4).mockResolvedValue(0), purgeExpiredSessions: jest.fn().mockResolvedValue(0),
      purgeExpired: jest.fn().mockResolvedValue(none),
    };
    const worker = new AccountPurgeWorkerService(purge as never, noActivity() as never, appSettingsWith());

    await worker.start();
    expect(log).toHaveBeenCalledWith('Removed 4 expired sign-up requests');
    log.mockClear();
    await jest.advanceTimersByTimeAsync(3_600_000);
    expect(purge.purgeExpiredSignUps).toHaveBeenCalledTimes(2);
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining('sign-up'));
    await worker.onModuleDestroy();
  });

  it('removes expired sessions on each run, logging only their count, and still purges accounts when that fails', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const purge = {
      purgeAfterDays: 30,
      purgeExpiredSignUps: jest.fn().mockResolvedValue(0),
      purgeExpiredSessions: jest.fn().mockResolvedValueOnce(6).mockRejectedValueOnce(new Error('database down')).mockResolvedValue(0),
      purgeExpired: jest.fn().mockResolvedValue(none),
    };
    const worker = new AccountPurgeWorkerService(purge as never, noActivity() as never, appSettingsWith());

    await worker.start();
    expect(log).toHaveBeenCalledWith('Removed 6 expired sessions');
    await jest.advanceTimersByTimeAsync(3_600_000);
    expect(error).toHaveBeenCalledWith('Failed to remove expired sessions', expect.stringContaining('database down'));
    expect(purge.purgeExpired).toHaveBeenCalledTimes(2);
    expect(purge.purgeExpiredSessions).toHaveBeenCalledTimes(2);
    await worker.onModuleDestroy();
  });

  it('still purges accounts when removing sign-up requests fails', async () => {
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const purge = {
      purgeAfterDays: 30,
      purgeExpiredSignUps: jest.fn().mockRejectedValue(new Error('database down')), purgeExpiredSessions: jest.fn().mockResolvedValue(0),
      purgeExpired: jest.fn().mockResolvedValue(none),
    };
    const worker = new AccountPurgeWorkerService(purge as never, noActivity() as never, appSettingsWith());

    await worker.start();
    expect(error).toHaveBeenCalledWith('Failed to remove expired sign-up requests', expect.stringContaining('database down'));
    expect(purge.purgeExpired).toHaveBeenCalledTimes(1);
    await worker.onModuleDestroy();
  });

  it('logs a sign-up purge failure that is not an Error without a stack', async () => {
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const purge = {
      purgeAfterDays: 30,
      purgeExpiredSignUps: jest.fn().mockRejectedValue('down'),
      purgeExpired: jest.fn().mockResolvedValue(none),
    };
    const worker = new AccountPurgeWorkerService(purge as never, noActivity() as never, appSettingsWith());

    await worker.start();
    expect(error).toHaveBeenCalledWith('Failed to remove expired sign-up requests', undefined);
    await worker.onModuleDestroy();
  });

  it('removes account activity older than a year on each run and logs only its count', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const purge = { purgeAfterDays: 30, purgeExpiredSignUps: jest.fn().mockResolvedValue(0), purgeExpiredSessions: jest.fn().mockResolvedValue(0), purgeExpired: jest.fn().mockResolvedValue(none) };
    const activity = { purgeExpired: jest.fn().mockResolvedValueOnce(12).mockResolvedValue(0) };
    const worker = new AccountPurgeWorkerService(purge as never, activity as never, appSettingsWith());

    await worker.start();
    expect(log).toHaveBeenCalledWith('Removed 12 account activity events older than a year');
    await jest.advanceTimersByTimeAsync(3_600_000);
    expect(activity.purgeExpired).toHaveBeenCalledTimes(2);
    await worker.onModuleDestroy();
  });

  it('still purges accounts when removing old account activity fails', async () => {
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const purge = { purgeAfterDays: 30, purgeExpiredSignUps: jest.fn().mockResolvedValue(0), purgeExpiredSessions: jest.fn().mockResolvedValue(0), purgeExpired: jest.fn().mockResolvedValue(none) };
    const activity = { purgeExpired: jest.fn().mockRejectedValue(new Error('database down')) };
    const worker = new AccountPurgeWorkerService(purge as never, activity as never, appSettingsWith());

    await worker.start();
    expect(error).toHaveBeenCalledWith(
      'Failed to remove account activity events older than a year',
      expect.stringContaining('database down'),
    );
    expect(purge.purgeExpired).toHaveBeenCalledTimes(1);
    await worker.onModuleDestroy();
  });
});
