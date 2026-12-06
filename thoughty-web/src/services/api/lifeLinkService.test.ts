import { describe, expect, it, vi } from 'vitest';

import { createLifeLinkService } from './lifeLinkService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('lifeLinkService', () => {
  it('reads and changes notes, an area’s entries, the check-in and its reminder at their addresses', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(ok({ success: true })));
    const service = createLifeLinkService(authFetch);

    await service.entryLinks();
    await service.linkEntry(12, '2026-03', 120);
    await service.unlinkEntry(31);
    await service.areaEntries(3, 10);
    await service.checkIn('2026-12-05');
    await service.reminder();
    await service.saveReminder({ enabled: true, push: false, deliveryHour: 19, timeZone: 'Europe/Paris' });
    await service.linkItemEntry(120, 9);
    await service.keepReflection('2026-12-06', 9);
    await service.dropReflection(4);

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/life/entry-links', undefined, undefined],
      ['/api/life/metrics/12/entry-links', 'POST', '{"period":"2026-03","entryId":120}'],
      ['/api/life/entry-links/31', 'DELETE', undefined],
      ['/api/life/areas/3/entries?limit=10', undefined, undefined],
      ['/api/life/check-in?today=2026-12-05', undefined, undefined],
      ['/api/life/check-in/reminder', undefined, undefined],
      ['/api/life/check-in/reminder', 'PUT', '{"enabled":true,"push":false,"deliveryHour":19,"timeZone":"Europe/Paris"}'],
      ['/api/life/log-items/120/entry-links', 'POST', '{"entryId":9}'],
      ['/api/life/check-in/reflections', 'POST', '{"day":"2026-12-06","entryId":9}'],
      ['/api/life/check-in/reflections/4', 'DELETE', undefined],
    ]);
  });

  it('says why a read failed in the writer’s words', async () => {
    const service = createLifeLinkService(vi.fn().mockResolvedValue(new Response('', { status: 500 })));
    await expect(service.areaEntries(3, 10)).resolves.toMatchObject({ error: 'lifeAreaEntriesFailed' });
    await expect(service.reminder()).resolves.toMatchObject({ error: 'lifeCheckInReminderLoadFailed' });
    await expect(service.keepReflection('2026-12-06', 9)).resolves.toMatchObject({ error: 'lifeReflectionSaveFailed' });
    await expect(service.dropReflection(4)).resolves.toMatchObject({ error: 'lifeReflectionRemoveFailed' });
  });
});
