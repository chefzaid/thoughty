import { describe, expect, it, vi } from 'vitest';

import { createWritersCalendarService } from './writersCalendarService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('writersCalendarService', () => {
  it('reads the calendar, saves a choice and reports the device', async () => {
    const authFetch = vi.fn().mockResolvedValue(ok({ effectiveTimeZone: 'Europe/Paris' }));
    const service = createWritersCalendarService(authFetch);

    await expect(service.get()).resolves.toEqual({ data: { effectiveTimeZone: 'Europe/Paris' }, error: null });
    await service.save({ timeZone: 'Asia/Tokyo', weekStart: null });
    await service.reportDevice({ timeZone: 'America/New_York', weekStart: 'sunday' });

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/config/calendar', undefined, undefined],
      ['/api/config/calendar', 'PUT', '{"timeZone":"Asia/Tokyo","weekStart":null}'],
      ['/api/config/calendar/device', 'PUT', '{"timeZone":"America/New_York","weekStart":"sunday"}'],
    ]);
  });

  it('gives a translation key when the request fails', async () => {
    const service = createWritersCalendarService(vi.fn().mockRejectedValue(new Error('offline')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.get()).resolves.toEqual({ data: null, error: 'writersCalendarLoadFailed' });
    await expect(service.save({ timeZone: null, weekStart: null })).resolves.toEqual({ data: null, error: 'writersCalendarSaveFailed' });
    await expect(service.reportDevice({ timeZone: 'UTC', weekStart: null })).resolves.toEqual({ data: null, error: 'writersCalendarSaveFailed' });
  });
});
