import { describe, expect, it, vi } from 'vitest';

import { createAdminService } from './adminService';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('adminService', () => {
  it('calls each Admin AI route with what it needs', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(json({ ok: true })));
    const service = createAdminService(authFetch);

    await expect(service.listModels()).resolves.toEqual({ data: { ok: true }, error: null });
    await service.setModel('chat', 'anthropic/claude-3.5-haiku');
    await service.clearModel('chat');
    await service.usage(90);
    await service.listDisabled();
    await service.lookupWriter('maya & co');
    await service.setAccess(7, false, 'Script');
    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/admin/ai/models', undefined, undefined],
      ['/api/admin/ai/models/chat', 'PUT', JSON.stringify({ model: 'anthropic/claude-3.5-haiku' })],
      ['/api/admin/ai/models/chat', 'DELETE', undefined],
      ['/api/admin/ai/usage?days=90', undefined, undefined],
      ['/api/admin/ai/access', undefined, undefined],
      ['/api/admin/ai/access/writer?writer=maya+%26+co', undefined, undefined],
      ['/api/admin/ai/access/7', 'PUT', JSON.stringify({ enabled: false, note: 'Script' })],
    ]);
  });

  it('gives the API’s code or a translation key when a request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const refused = createAdminService(vi.fn().mockResolvedValue(
      json({ statusCode: 403, message: 'x', error: 'Forbidden', code: 'ADMIN_ONLY' }, 403),
    ));
    await expect(refused.listModels()).resolves.toEqual({ data: null, error: 'apiError_ADMIN_ONLY' });

    const offline = createAdminService(vi.fn().mockRejectedValue(new Error('offline')));
    await expect(offline.listModels()).resolves.toEqual({ data: null, error: 'adminModelsLoadError' });
    await expect(offline.setModel('tag', 'a/b')).resolves.toEqual({ data: null, error: 'adminModelSaveError' });
    await expect(offline.clearModel('tag')).resolves.toEqual({ data: null, error: 'adminModelSaveError' });
    await expect(offline.usage(7)).resolves.toEqual({ data: null, error: 'adminUsageLoadError' });
    await expect(offline.listDisabled()).resolves.toEqual({ data: null, error: 'adminAccessLoadError' });
    await expect(offline.lookupWriter('maya')).resolves.toEqual({ data: null, error: 'adminAccessLookupError' });
    await expect(offline.setAccess(7, true, 'Back')).resolves.toEqual({ data: null, error: 'adminAccessSaveError' });
  });
});
