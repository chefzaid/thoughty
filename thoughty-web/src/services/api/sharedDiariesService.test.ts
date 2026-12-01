import { describe, expect, it, vi } from 'vitest';
import { createSharedDiariesService } from './sharedDiariesService';

const json = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 403, json: () => Promise.resolve(body), headers: new Headers() });

describe('sharedDiariesService', () => {
  it('reads and changes a diary’s members and the invites at their routes', async () => {
    const authFetch = vi.fn().mockResolvedValue(json({ members: [] }));
    const service = createSharedDiariesService(authFetch);

    await service.sharedWithMe();
    await service.members(7);
    await service.invite(7, 4);
    await service.remove(7, 4);
    await service.leave(7);
    await service.invites();
    await service.accept(7);
    await service.decline(7);

    expect(authFetch.mock.calls).toEqual([
      ['/api/diaries/shared'],
      ['/api/diaries/7/members'],
      ['/api/diaries/7/members/4', { method: 'PUT' }],
      ['/api/diaries/7/members/4', { method: 'DELETE' }],
      ['/api/diaries/7/membership', { method: 'DELETE' }],
      ['/api/diary-invites'],
      ['/api/diary-invites/7/accept', { method: 'POST' }],
      ['/api/diary-invites/7', { method: 'DELETE' }],
    ]);
  });

  it('answers the API’s coded reason when a change is refused', async () => {
    const service = createSharedDiariesService(vi.fn().mockResolvedValue(json({ code: 'SHARED_DIARY_FULL', message: 'Full' }, false)));

    await expect(service.invite(7, 4)).resolves.toEqual({ data: null, error: 'apiError_SHARED_DIARY_FULL' });
  });

  it('downloads the reader’s own entries of a diary as JSON, named as the API names the file', async () => {
    const blob = new Blob(['[]']);
    const authFetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, blob: () => Promise.resolve(blob), headers: new Headers({ 'Content-Disposition': 'attachment; filename="family.json"' }) })
      .mockResolvedValueOnce({ ok: true, blob: () => Promise.resolve(blob), headers: new Headers() })
      .mockResolvedValueOnce({ ok: false })
      .mockRejectedValueOnce(new Error('offline'));
    const service = createSharedDiariesService(authFetch);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.exportMine(7, '2026-12-01')).resolves.toEqual({ blob, filename: 'family.json' });
    expect(authFetch).toHaveBeenCalledWith('/api/io/export?diaryId=7&format=json&today=2026-12-01');
    await expect(service.exportMine(7, '2026-12-01')).resolves.toEqual({ blob, filename: 'thoughty_export_2026-12-01.json' });
    await expect(service.exportMine(7, '2026-12-01')).resolves.toBeNull();
    await expect(service.exportMine(7, '2026-12-01')).resolves.toBeNull();
  });
});
