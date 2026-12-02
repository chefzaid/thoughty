import { describe, expect, it, vi } from 'vitest';

import { createEntryDiariesService } from './entryDiariesService';
import { createDiariesService } from './diariesService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('entryDiariesService', () => {
  it('sets an entry’s other diaries, changes many at once, and counts what deleting a diary touches', async () => {
    const authFetch = vi.fn()
      .mockResolvedValueOnce(ok({ diaryIds: [2] }))
      .mockResolvedValueOnce(ok({ success: true, affectedCount: 1, skippedCount: 0 }))
      .mockResolvedValueOnce(ok({ onlyHere: 1, alsoElsewhere: 2 }));
    const service = createEntryDiariesService(authFetch);

    await expect(service.set(4, [2])).resolves.toEqual({ data: { diaryIds: [2] }, error: null });
    await expect(service.bulk([4, 5], 2, 'add')).resolves.toMatchObject({ data: { affectedCount: 1 } });
    await expect(service.diaryDeletion(2)).resolves.toEqual({ data: { onlyHere: 1, alsoElsewhere: 2 }, error: null });

    expect(authFetch).toHaveBeenNthCalledWith(1, '/api/entries/4/diaries', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ diaryIds: [2] }),
    });
    expect(authFetch).toHaveBeenNthCalledWith(2, '/api/entries/bulk/diaries', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [4, 5], diaryId: 2, action: 'add' }),
    });
    expect(authFetch).toHaveBeenNthCalledWith(3, '/api/diaries/2/deletion');
  });

  it('gives the API error', async () => {
    const refused = new Response(JSON.stringify({ code: 'ENTRY_DIARIES_LOCKED', message: 'Locked' }), { status: 409 });
    const service = createEntryDiariesService(vi.fn().mockResolvedValue(refused));
    await expect(service.set(4, [3])).resolves.toEqual({ data: null, error: 'apiError_ENTRY_DIARIES_LOCKED' });
  });

  it('deletes a diary with the writer’s choices for the entries only in it and also elsewhere', async () => {
    const authFetch = vi.fn().mockResolvedValue(ok({ success: true }));
    const diaries = createDiariesService(authFetch);

    await expect(diaries.deleteDiary(3, { onlyHere: 'bin', alsoElsewhere: 'keep' })).resolves.toEqual({ success: true });
    await diaries.deleteDiary(3, { alsoElsewhere: 'delete' });
    await diaries.deleteDiary(3);
    expect(authFetch).toHaveBeenNthCalledWith(1, '/api/diaries/3?onlyHere=bin&alsoElsewhere=keep', { method: 'DELETE' });
    expect(authFetch).toHaveBeenNthCalledWith(2, '/api/diaries/3?alsoElsewhere=delete', { method: 'DELETE' });
    expect(authFetch).toHaveBeenNthCalledWith(3, '/api/diaries/3', { method: 'DELETE' });
  });
});
