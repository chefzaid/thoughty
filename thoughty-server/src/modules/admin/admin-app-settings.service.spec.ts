import { BadRequestException, ConflictException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { AdminAppSettingsService } from './admin-app-settings.service';

const updatedAt = new Date('2026-12-01T09:00:00Z');
const announcementRow = (value: Record<string, unknown>) => ({
  key: 'announcement',
  value: JSON.stringify({ id: 'a1', en: 'Hello', fr: 'Bonjour', severity: 'info', endsAt: null, publishedAt: '2026-12-01T09:00:00Z', ...value }),
  updated_at: updatedAt,
  updated_by: 'owner',
});

describe('AdminAppSettingsService', () => {
  /** A data source whose settings are `rows`; in the transaction, the locked row is `current` (none by default). */
  const setup = (rows: unknown[] = [], current?: string) => {
    const manager = { query: jest.fn() };
    manager.query.mockResolvedValueOnce(current === undefined ? [] : [{ value: current }]);
    manager.query.mockResolvedValue([]);
    const dataSource = {
      query: jest.fn().mockResolvedValue(rows),
      transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)),
    };
    const settings = { invalidate: jest.fn() };
    const service = new AdminAppSettingsService(dataSource as never, settings as never);
    const logged = () => manager.query.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO admin_actions'))?.[1] as unknown[];
    return { manager, dataSource, settings, service, logged };
  };

  it('lists the announcement, maintenance and every limit with its default and bounds', async () => {
    const { service } = setup([
      announcementRow({ endsAt: '2026-01-01T00:00:00Z' }),
      { key: 'maintenance', value: JSON.stringify({ message: 'Back at ten', since: '2026-12-01T09:00:00Z' }), updated_at: updatedAt, updated_by: null },
      { key: 'limit.pushDevices', value: '4', updated_at: updatedAt, updated_by: 'owner' },
    ]);

    const settings = await service.get();

    expect(settings.cacheSeconds).toBe(30);
    expect(settings.announcement).toEqual(expect.objectContaining({ id: 'a1', showing: false, updatedBy: 'owner' }));
    expect(settings.maintenance).toEqual({ readOnly: true, message: 'Back at ten', since: '2026-12-01T09:00:00.000Z', updatedBy: null });
    expect(settings.limits).toHaveLength(8);
    expect(settings.limits.find((limit) => limit.key === 'pushDevices')).toEqual({
      key: 'pushDevices',
      unit: 'count',
      value: 4,
      default: 10,
      min: 1,
      max: 20,
      overridden: true,
      updatedAt: '2026-12-01T09:00:00.000Z',
      updatedBy: 'owner',
    });
    expect(settings.limits.find((limit) => limit.key === 'uploadFileMb')).toEqual(
      expect.objectContaining({ value: 5, overridden: false, updatedAt: null, updatedBy: null }),
    );
  });

  it('says maintenance is off without its row', async () => {
    const { service } = setup();
    await expect(service.get()).resolves.toEqual(
      expect.objectContaining({ announcement: null, maintenance: { readOnly: false, message: null, since: null, updatedBy: null } }),
    );
  });

  it('publishes an announcement with a new id, logging it with the note', async () => {
    const { service, manager, settings, logged } = setup([], announcementRow({}).value);

    await service.publishAnnouncement(4, { en: 'Read-only on Sunday', fr: '', severity: 'warning', endsAt: '2099-01-01T00:00:00Z', note: ' Upgrade ' });

    const [, [key, value, adminId]] = manager.query.mock.calls[1] as [string, [string, string, number]];
    expect([key, adminId]).toEqual(['announcement', 4]);
    expect(JSON.parse(value)).toEqual(
      expect.objectContaining({ en: 'Read-only on Sunday', fr: '', es: '', severity: 'warning', endsAt: '2099-01-01T00:00:00.000Z' }),
    );
    expect(JSON.parse(value).id).not.toBe('a1');
    expect(logged()).toEqual([4, 'banner_publish', 'announcement', announcementRow({}).value, value, 'Upgrade']);
    expect(settings.invalidate).toHaveBeenCalled();
  });

  it('publishes an announcement written in Spanish alone', async () => {
    const { service, manager } = setup();

    await service.publishAnnouncement(4, { en: '', fr: '', es: 'Solo lectura el domingo' });

    const [, [, value]] = manager.query.mock.calls[1] as [string, [string, string, number]];
    expect(JSON.parse(value)).toEqual(expect.objectContaining({ en: '', fr: '', es: 'Solo lectura el domingo', severity: 'info', endsAt: null }));
  });

  it('refuses an announcement without text, or one that has already ended', async () => {
    const { service, dataSource } = setup();
    await expectApiError(service.publishAnnouncement(4, { en: '', fr: '' }), BadRequestException, 'VALIDATION_FAILED');
    await expectApiError(service.publishAnnouncement(4, { en: '', fr: '', es: '' }), BadRequestException, 'VALIDATION_FAILED');
    await expectApiError(
      service.publishAnnouncement(4, { en: 'Hi', fr: '', endsAt: '2020-01-01T00:00:00Z' }),
      BadRequestException,
      'VALIDATION_FAILED',
    );
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('unpublishes the announcement, and refuses when there is none', async () => {
    const published = setup([], 'stored');
    await published.service.unpublishAnnouncement(4, null);
    expect(published.manager.query).toHaveBeenCalledWith('DELETE FROM app_settings WHERE key = $1', ['announcement']);
    expect(published.logged()).toEqual([4, 'banner_unpublish', 'announcement', 'stored', null, null]);

    await expectApiError(setup().service.unpublishAnnouncement(4), ConflictException, 'ADMIN_ANNOUNCEMENT_NONE');
  });

  it('turns maintenance on, keeps when it started while changing its message, and turns it off', async () => {
    const off = setup();
    await off.service.setMaintenance(4, { readOnly: true, message: '  ' });
    const [, [, value]] = off.manager.query.mock.calls[1] as [string, [string, string]];
    expect(JSON.parse(value)).toEqual({ message: null, since: expect.any(String) });
    expect(off.logged()?.[1]).toBe('maintenance_on');

    const on = setup([], JSON.stringify({ message: null, since: '2026-12-01T09:00:00.000Z' }));
    await on.service.setMaintenance(4, { readOnly: true, message: 'Back at ten' });
    const [, [, changed]] = on.manager.query.mock.calls[1] as [string, [string, string]];
    expect(JSON.parse(changed)).toEqual({ message: 'Back at ten', since: '2026-12-01T09:00:00.000Z' });

    const turningOff = setup([], changed);
    await turningOff.service.setMaintenance(4, { readOnly: false, note: 'Migration done' });
    expect(turningOff.logged()).toEqual([4, 'maintenance_off', 'maintenance', changed, null, 'Migration done']);

    await expectApiError(setup().service.setMaintenance(4, { readOnly: false }), ConflictException, 'ADMIN_MAINTENANCE_UNCHANGED');
  });

  it('changes and logs nothing when the value is already stored', async () => {
    const same = setup([], JSON.stringify({ message: 'Back at ten', since: '2026-12-01T09:00:00.000Z' }));
    await same.service.setMaintenance(4, { readOnly: true, message: 'Back at ten' });
    expect(same.manager.query).toHaveBeenCalledTimes(1);

    const limit = setup([], '4');
    await limit.service.setLimit(4, 'pushDevices', 4);
    expect(limit.manager.query).toHaveBeenCalledTimes(1);
  });

  it('sets a limit within its bounds only, and resets it to its default', async () => {
    const { service, logged } = setup([], '10');
    await service.setLimit(4, 'pushDevices', 3, 'Costs');
    expect(logged()).toEqual([4, 'limit_set', 'limit.pushDevices', '10', '3', 'Costs']);

    for (const value of [0, 21, 2.5]) {
      await expectApiError(setup().service.setLimit(4, 'pushDevices', value), BadRequestException, 'ADMIN_LIMIT_OUT_OF_RANGE');
    }
    await expect(setup().service.setLimit(4, 'pushDevices', 20)).resolves.toBeDefined();
    await expect(setup().service.setLimit(4, 'pushDevices', 1)).resolves.toBeDefined();

    const reset = setup([], '3');
    await reset.service.resetLimit(4, 'pushDevices');
    expect(reset.logged()).toEqual([4, 'limit_reset', 'limit.pushDevices', '3', null, null]);
    await expectApiError(setup().service.resetLimit(4, 'pushDevices'), ConflictException, 'ADMIN_LIMIT_NOT_OVERRIDDEN');
  });
});
