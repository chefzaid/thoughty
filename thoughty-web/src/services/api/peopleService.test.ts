import { describe, expect, it, vi } from 'vitest';

import { createPeopleService } from './peopleService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('peopleService', () => {
  it('lists, renames, dates, marks as contacted, merges and deletes people', async () => {
    const authFetch = vi.fn().mockResolvedValue(ok({ people: [], limit: 1000 }));
    const service = createPeopleService(authFetch);

    await expect(service.list()).resolves.toEqual({ data: { people: [], limit: 1000 }, error: null });
    await service.update(12, { name: 'Marie Curie' });
    await service.update(12, { name: 'Marie', dates: [{ kind: 'birthday', label: 'First', month: 3, day: 14, year: null }] });
    await service.markContacted(12, '2026-11-22');
    await service.merge(12, 14);
    await service.remove(12);
    await service.mentionsOverTime(12, '2026-11-22');
    await service.groupMentionsOverTime('Friends & co', '2026-11-22');
    await service.mentionsByMonth('2026-11-22');

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/people', undefined, undefined],
      ['/api/people/12', 'PATCH', '{"name":"Marie Curie"}'],
      ['/api/people/12', 'PATCH', '{"name":"Marie","dates":[{"kind":"birthday","label":"First","month":3,"day":14,"year":null}]}'],
      ['/api/people/12/contacted', 'POST', '{"today":"2026-11-22"}'],
      ['/api/people/12/merge', 'POST', '{"duplicateId":14}'],
      ['/api/people/12', 'DELETE', undefined],
      ['/api/people/12/mentions-over-time?today=2026-11-22', undefined, undefined],
      ['/api/people/mentions-over-time?group=Friends+%26+co&today=2026-11-22', undefined, undefined],
      ['/api/people/mentions-by-month?today=2026-11-22', undefined, undefined],
    ]);
  });

  it('gives the API error code to translate, or a translation key when the request fails', async () => {
    const missing = new Response(
      JSON.stringify({ statusCode: 404, message: 'Person not found', code: 'PERSON_NOT_FOUND' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } },
    );
    const service = createPeopleService(vi.fn().mockResolvedValueOnce(missing).mockRejectedValue(new Error('offline')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.update(12, { name: 'Marie' })).resolves.toEqual({ data: null, error: 'apiError_PERSON_NOT_FOUND' });
    await expect(service.merge(12, 14)).resolves.toEqual({ data: null, error: 'personMergeFailed' });
    await expect(service.markContacted(12, '2026-11-22')).resolves.toEqual({ data: null, error: 'reachOutContactFailed' });
    await expect(service.remove(12)).resolves.toEqual({ data: null, error: 'personDeleteFailed' });
    await expect(service.mentionsOverTime(12, '2026-11-22')).resolves.toEqual({ data: null, error: 'personMentionsFailed' });
    await expect(service.list()).resolves.toEqual({ data: null, error: 'peopleLoadFailed' });
  });
});
