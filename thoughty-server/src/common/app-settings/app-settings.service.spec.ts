import { appSettingsWith } from './app-settings.test-helpers';

describe('AppSettingsService', () => {
  it('gives every limit its default until an admin sets one', async () => {
    const settings = appSettingsWith({ limits: { pushDevices: 3 } });

    await expect(settings.limit('pushDevices')).resolves.toBe(3);
    await expect(settings.limit('groupMembers')).resolves.toBe(20);
    await expect(settings.limits()).resolves.toEqual(expect.objectContaining({ pushDevices: 3, uploadVideoMb: 50 }));
  });

  it('reads read-only maintenance and the announcement', async () => {
    const off = appSettingsWith();
    await expect(off.isReadOnly()).resolves.toBe(false);
    await expect(off.maintenance()).resolves.toBeNull();
    await expect(off.announcement()).resolves.toBeNull();

    const on = appSettingsWith({
      maintenance: { message: 'Back at ten' },
      values: { announcement: JSON.stringify({ id: 'a1', en: 'Hello', fr: '', publishedAt: '2026-12-01T09:00:00Z' }) },
    });
    await expect(on.isReadOnly()).resolves.toBe(true);
    await expect(on.maintenance()).resolves.toEqual(expect.objectContaining({ message: 'Back at ten' }));
    await expect(on.announcement()).resolves.toEqual(expect.objectContaining({ id: 'a1', severity: 'info', endsAt: null }));
  });

  it('runs a background job only while the app is writable', async () => {
    const job = jest.fn().mockResolvedValue(3);

    await expect(appSettingsWith().whileWritable(job)).resolves.toBe(3);
    await expect(appSettingsWith({ maintenance: { message: null } }).whileWritable(job)).resolves.toBeNull();
    expect(job).toHaveBeenCalledTimes(1);
  });

  it('forgets its copy through the cache', () => {
    const settings = appSettingsWith();
    const invalidate = jest.spyOn(settings['cache'], 'invalidate');
    settings.invalidate();
    expect(invalidate).toHaveBeenCalled();
  });
});
