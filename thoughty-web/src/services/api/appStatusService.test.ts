import { describe, expect, it, vi } from 'vitest';

import { createAdminSettingsService } from './adminSettingsService';
import { createAppStatusService } from './appStatusService';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const calls = (authFetch: ReturnType<typeof vi.fn>) =>
  authFetch.mock.calls.map(([url, options]) => [url, (options as RequestInit | undefined)?.method, (options as RequestInit | undefined)?.body]);

describe('appStatusService', () => {
  it('reads the app status and dismisses the announcement', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(json({ ok: true })));
    const service = createAppStatusService(authFetch);

    await expect(service.status()).resolves.toEqual({ data: { ok: true }, error: null });
    await service.dismissAnnouncement('a1');
    expect(calls(authFetch)).toEqual([
      ['/api/app-status', undefined, undefined],
      ['/api/app-status/announcement/dismissal', 'PUT', JSON.stringify({ id: 'a1' })],
    ]);
  });

  it('turns a refusal into its translation key', async () => {
    const authFetch = vi.fn().mockResolvedValue(json({ code: 'MAINTENANCE_READ_ONLY', message: 'Back soon' }, 503));
    await expect(createAppStatusService(authFetch).dismissAnnouncement('a1')).resolves.toEqual({ data: null, error: 'apiError_MAINTENANCE_READ_ONLY' });
  });
});

describe('adminSettingsService', () => {
  it('calls each app settings route, with the note only when one is written', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(json({ ok: true })));
    const service = createAdminSettingsService(authFetch);

    await service.get();
    await service.publishAnnouncement({ en: 'Hi', fr: '', es: '', severity: 'info' });
    await service.unpublishAnnouncement('  ');
    await service.setMaintenance(true, ' Back at ten ', 'Migration');
    await service.setMaintenance(false, 'ignored', '');
    await service.setLimit('pushDevices', 3, 'Costs');
    await service.resetLimit('pushDevices', '');
    expect(calls(authFetch)).toEqual([
      ['/api/admin/settings', undefined, undefined],
      ['/api/admin/settings/announcement', 'PUT', JSON.stringify({ en: 'Hi', fr: '', es: '', severity: 'info' })],
      ['/api/admin/settings/announcement/unpublish', 'POST', '{}'],
      ['/api/admin/settings/maintenance', 'PUT', JSON.stringify({ readOnly: true, message: 'Back at ten', note: 'Migration' })],
      ['/api/admin/settings/maintenance', 'PUT', JSON.stringify({ readOnly: false })],
      ['/api/admin/settings/limits/pushDevices', 'PUT', JSON.stringify({ value: 3, note: 'Costs' })],
      ['/api/admin/settings/limits/pushDevices/reset', 'POST', '{}'],
    ]);
  });

  it('turns a failed load or change into its translation key', async () => {
    const service = createAdminSettingsService(vi.fn().mockResolvedValue(json({ code: 'ADMIN_ONLY' }, 403)));
    await expect(service.get()).resolves.toEqual({ data: null, error: 'apiError_ADMIN_ONLY' });
    const broken = createAdminSettingsService(vi.fn().mockResolvedValue(new Response('', { status: 500 })));
    await expect(broken.setLimit('groupMembers', 5, '')).resolves.toEqual({ data: null, error: 'adminSettingsSaveError' });
  });
});
