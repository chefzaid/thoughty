import { APP_SETTINGS_CACHE_RETRY_MS, APP_SETTINGS_CACHE_TTL_MS, AppSettingsCacheService } from './app-settings-cache.service';

describe('AppSettingsCacheService', () => {
  let now = Date.parse('2026-12-01T09:00:00Z');

  beforeEach(() => {
    jest.spyOn(Date, 'now').mockImplementation(() => now);
  });

  afterEach(() => jest.restoreAllMocks());

  it('reads every setting once per time to live', async () => {
    const find = jest.fn().mockResolvedValue([{ key: 'maintenance', value: '{}' }]);
    const cache = new AppSettingsCacheService({ find });

    await expect(cache.get('maintenance')).resolves.toBe('{}');
    await expect(cache.get('announcement')).resolves.toBeUndefined();
    expect(find).toHaveBeenCalledTimes(1);
    expect(find).toHaveBeenCalledWith({ select: { key: true, value: true } });

    // Another replica's change shows once the copy expires, not before
    find.mockResolvedValue([]);
    now += APP_SETTINGS_CACHE_TTL_MS - 1;
    await expect(cache.get('maintenance')).resolves.toBe('{}');
    now += 1;
    await expect(cache.get('maintenance')).resolves.toBeUndefined();
    expect(find).toHaveBeenCalledTimes(2);
  });

  it('reads at once after this process changed a setting, and only once for calls made together', async () => {
    let answer: (rows: unknown[]) => void = () => undefined;
    const find = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const cache = new AppSettingsCacheService({ find });
    await cache.values();

    cache.invalidate();
    const both = Promise.all([cache.get('a'), cache.get('b')]);
    answer([
      { key: 'a', value: '1' },
      { key: 'b', value: '2' },
    ]);

    await expect(both).resolves.toEqual(['1', '2']);
    expect(find).toHaveBeenCalledTimes(2);
  });

  it('keeps what it knew when the database cannot be read, and tries again soon', async () => {
    const find = jest
      .fn()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce([{ key: 'a', value: '1' }])
      .mockRejectedValueOnce('down');
    const cache = new AppSettingsCacheService({ find });
    jest.spyOn(cache['logger'], 'warn').mockImplementation(() => undefined);

    // Nothing known yet: every default
    await expect(cache.get('a')).resolves.toBeUndefined();
    now += APP_SETTINGS_CACHE_RETRY_MS;
    await expect(cache.get('a')).resolves.toBe('1');
    now += APP_SETTINGS_CACHE_TTL_MS;
    await expect(cache.get('a')).resolves.toBe('1');
    expect(find).toHaveBeenCalledTimes(3);
  });

  it('does not cache stale rows when invalidated during an in-flight load', async () => {
    let resolveStale: (rows: unknown[]) => void = () => undefined;
    const find = jest
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => (resolveStale = resolve)))
      .mockResolvedValueOnce([{ key: 'maintenance', value: '{"enabled":true}' }]);
    const cache = new AppSettingsCacheService({ find });

    const staleRead = cache.get('maintenance');
    cache.invalidate();
    const freshRead = cache.get('maintenance');
    resolveStale([{ key: 'maintenance', value: '{"enabled":false}' }]);

    await expect(staleRead).resolves.toBe('{"enabled":false}');
    await expect(freshRead).resolves.toBe('{"enabled":true}');
    await expect(cache.get('maintenance')).resolves.toBe('{"enabled":true}');
    expect(find).toHaveBeenCalledTimes(2);
  });
});
