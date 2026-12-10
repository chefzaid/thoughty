import { describeContract } from './contract-suite';
import { createEntry, todayIso } from './contract-fixtures';
import type { ApiErrorCode } from '../../src/common/errors/api-error-codes';

interface Highlights {
  rereadReminders: { id: number; reread_on: string | null }[];
}

describeContract('rereading', (context) => {
  const call: typeof context.client.call = (operation, options) =>
    context.client.call(operation, options);
  const dueIds = async (today: string) => {
    const response = await call('GET /api/entries/highlights', {
      as: context.alice,
      query: new URLSearchParams({ today }),
      status: 200,
    });
    return (response.body as Highlights).rereadReminders.map((entry) => entry.id);
  };

  it('asks to reread an entry on a day, shows it in Highlights from that day and clears it when done', async () => {
    const { alice, bob } = context;
    const entryId = await createEntry(context, alice, { text: 'The day we moved', date: '2025-04-01' });
    const tomorrow = todayIso(1);

    const set = await call('PUT /api/entries/{id}/reread-reminder', {
      as: alice,
      params: { id: entryId },
      json: { rereadOn: tomorrow, today: todayIso() },
      status: 200,
    });
    expect(set.body).toMatchObject({ success: true, entry: { id: entryId, reread_on: tomorrow } });
    expect(await dueIds(todayIso())).toEqual([]);
    // Tomorrow on the writer's clock, which may already be today in UTC+14
    expect(await dueIds(tomorrow)).toEqual([entryId]);

    await call('PUT /api/entries/{id}/reread-reminder', {
      as: bob,
      params: { id: entryId },
      json: { rereadOn: tomorrow, today: todayIso() },
      status: 404,
      code: 'ENTRY_NOT_FOUND',
    });
    await call('DELETE /api/entries/{id}/reread-reminder', {
      as: bob,
      params: { id: entryId },
      status: 404,
      code: 'ENTRY_NOT_FOUND',
    });

    const done = await call('DELETE /api/entries/{id}/reread-reminder', {
      as: alice,
      params: { id: entryId },
      status: 200,
    });
    expect(done.body).toMatchObject({ success: true, entry: { id: entryId, reread_on: null } });
    expect(await dueIds(tomorrow)).toEqual([]);
  });

  it('refuses today or a day past fifty years, a sealed time capsule and an entry in the recycle bin', async () => {
    const { alice } = context;
    const entryId = await createEntry(context, alice, { text: 'An ordinary day' });
    for (const rereadOn of [todayIso(), todayIso(366 * 50)]) {
      await call('PUT /api/entries/{id}/reread-reminder', {
        as: alice,
        params: { id: entryId },
        json: { rereadOn, today: todayIso() },
        status: 400,
        code: 'REREAD_DATE_INVALID',
      });
    }
    await call('PUT /api/entries/{id}/reread-reminder', {
      as: alice,
      params: { id: entryId },
      json: { rereadOn: '2026-02-30', today: todayIso() },
      status: 400,
      code: 'VALIDATION_FAILED',
    });

    const created = await call('POST /api/entries', {
      as: alice,
      json: {
        text: 'A letter to next year',
        tags: [],
        date: todayIso(),
        visibility: 'private',
        format: 'plain',
        seal: { opensOn: todayIso(365), openHour: 9, timeZone: 'Europe/Paris' },
      },
      status: 201,
    });
    await call('PUT /api/entries/{id}/reread-reminder', {
      as: alice,
      params: { id: (created.body as { entryId: number }).entryId },
      json: { rereadOn: todayIso(7), today: todayIso() },
      status: 409,
      code: 'ENTRY_SEALED',
    });

    await call('DELETE /api/entries/{id}', { as: alice, params: { id: entryId }, status: 200 });
    await call('PUT /api/entries/{id}/reread-reminder', {
      as: alice,
      params: { id: entryId },
      json: { rereadOn: todayIso(7), today: todayIso() },
      status: 404,
      code: 'ENTRY_NOT_FOUND',
    });
  });

  it('reads the filtered entries oldest first, one at a time with their neighbours, and only the writer’s', async () => {
    const { alice, bob } = context;
    const first = await createEntry(context, alice, { text: 'Lighthouse at dusk', tags: ['lighthouse'], date: '2023-06-02' });
    const second = await createEntry(context, alice, { text: 'Lighthouse in the fog', tags: ['lighthouse'], date: '2023-06-20' });
    const other = await createEntry(context, alice, { text: 'Not a lighthouse day', tags: ['errands'], date: '2023-06-10' });
    const read = (as: typeof alice, query: Record<string, string>, status: number) => {
      const code = ({ 400: 'VALIDATION_FAILED', 404: query.entryId ? 'ENTRY_READER_NOT_FOUND' : 'ENTRY_READER_NO_MATCH' } as const)[status as 400 | 404];
      return call('GET /api/entries/reader', { as, query: new URLSearchParams(query), status, code });
    };

    const opened = await read(alice, { tags: 'lighthouse', month: '2023-06', archiveStatus: 'active' }, 200);
    expect(opened.body).toMatchObject({ entry: { id: first, content: 'Lighthouse at dusk' }, previousId: null, nextId: second, position: 1, total: 2 });
    const next = await read(alice, { tags: 'lighthouse', entryId: String(second) }, 200);
    expect(next.body).toMatchObject({ entry: { id: second }, previousId: first, nextId: null, position: 2, total: 2 });
    await read(alice, { tags: 'lighthouse', month: '2023-01' }, 404);
    await read(alice, { tags: 'lighthouse', entryId: String(other) }, 404);
    await read(bob, { entryId: String(first) }, 404);
    await read(alice, { month: '2023-6' }, 400);
  });

  it('offers up to three of the writer’s favorite or gratitude entries, never the one just written or another writer’s', async () => {
    const { alice, bob } = context;
    const favorite = await createEntry(context, alice, { text: 'Swimming at dawn', date: '2024-07-01' });
    await call('PATCH /api/entries/{id}/favorite', { as: alice, params: { id: favorite }, json: { isFavorite: true }, status: 200 });
    const grateful = await createEntry(context, alice, { text: 'Soup from Lea', tags: ['gratitude'], date: '2024-07-02' });
    await createEntry(context, alice, { text: 'Errands', tags: ['errands'], date: '2024-07-03' });
    const justWritten = await createEntry(context, alice, { text: 'A hard day', mood: 1, tags: ['gratitude'] });
    const comfort = (as: typeof alice, query: Record<string, string>, status = 200) =>
      call('GET /api/entries/comfort-reads', { as, query: new URLSearchParams(query), status, ...(status === 400 ? { code: 'VALIDATION_FAILED' } : {}) });

    const offered = (await comfort(alice, { excludeId: String(justWritten) })).body as { entries: { id: number; excerpt: string }[] };
    expect(offered.entries.map((entry) => entry.id).sort((a, b) => a - b)).toEqual([favorite, grateful]);
    expect(offered.entries.find((entry) => entry.id === favorite)).toMatchObject({ date: '2024-07-01', index: 1, title: null, excerpt: 'Swimming at dawn' });
    expect((await comfort(bob, {})).body).toEqual({ entries: [] });
    await comfort(alice, { excludeId: 'last' }, 400);
  });

  it('gives a person a birthday and anniversaries, shows each in Highlights on the writer’s day with their entries, and downloads them', async () => {
    const { alice, bob } = context;
    const today = todayIso();
    const [year, month, day] = today.split('-').map(Number);
    await createEntry(context, alice, { text: 'Lunch with @Ines', date: '2024-05-01' });
    const newest = await createEntry(context, alice, { text: 'Called @Ines', date: '2025-05-01' });
    const people = (await call('GET /api/people', { as: alice, status: 200 })).body as { people: { id: number; name: string }[] };
    const ines = people.people.find((person) => person.name === 'Ines')!.id;
    const save = (as: typeof alice, dates: unknown, status = 200, code?: ApiErrorCode) =>
      call('PATCH /api/people/{id}', { as, params: { id: ines }, json: { name: 'Ines', dates }, status, ...(code ? { code } : {}) });
    const birthdays = async () => ((await call('GET /api/entries/highlights', {
      as: alice,
      query: new URLSearchParams({ today }),
      status: 200,
    })).body as { personDates: { id: number; date: { kind: string; label: string | null }; years: number | null; entryCount: number; latestEntry: { id: number } | null }[] }).personDates;

    const birthday = { kind: 'birthday', label: null, month, day, year: year - 28 };
    const wedding = { kind: 'anniversary', label: 'Wedding', month, day, year: year - 3 };
    const saved = await save(alice, [{ ...wedding, label: '  Wedding ' }, birthday]);
    expect(saved.body).toMatchObject({ id: ines, dates: [birthday, wedding] });
    expect(await birthdays()).toEqual([
      expect.objectContaining({ id: ines, date: expect.objectContaining({ kind: 'birthday' }), years: 28, entryCount: 2, latestEntry: expect.objectContaining({ id: newest }) }),
      expect.objectContaining({ id: ines, date: expect.objectContaining({ kind: 'anniversary', label: 'Wedding' }), years: 3 }),
    ]);

    await save(alice, [{ kind: 'birthday', month: 4, day: 31 }], 400, 'PERSON_DATE_INVALID');
    await save(alice, [{ kind: 'birthday', month: 2, day: 29, year: 2023 }], 400, 'PERSON_DATE_INVALID');
    await save(alice, [{ kind: 'birthday', month: 1, day: 1, year: 86 }], 400, 'PERSON_DATE_YEAR_INVALID');
    await save(alice, [{ kind: 'anniversary', month: 1, day: 1, year: year + 2 }], 400, 'PERSON_DATE_IN_FUTURE');
    await save(alice, [birthday, { ...birthday, day: 1, month: 1 }], 400, 'PERSON_DATE_BIRTHDAY_TWICE');
    await save(alice, [{ kind: 'nameday', month: 1, day: 1 }], 400, 'VALIDATION_FAILED');
    await save(alice, [{ ...wedding, label: 'l'.repeat(41) }], 400, 'VALIDATION_FAILED');
    await save(alice, Array.from({ length: 11 }, () => wedding), 400, 'VALIDATION_FAILED');
    await save(alice, null, 400, 'VALIDATION_FAILED');
    await save(bob, [], 404, 'PERSON_NOT_FOUND');

    const download = await call('GET /api/config/download-data', { as: alice, query: { today }, status: 200, contentType: /^application\/json/ });
    expect((download.body as { people: { id: number; dates: unknown }[] }).people).toContainEqual(
      expect.objectContaining({ id: ines, dates: [birthday, wedding] }),
    );

    expect((await save(alice, [{ kind: 'anniversary', month, day }])).body).toMatchObject({ dates: [{ kind: 'anniversary', label: null, year: null }] });
    expect(await birthdays()).toEqual([expect.objectContaining({ id: ines, years: null })]);
    expect((await save(alice, [])).body).toMatchObject({ dates: [] });
    expect(await birthdays()).toEqual([]);
  });

  it('reminds the writer to reach out to a person once the days have passed, until they record a contact', async () => {
    const { alice, bob } = context;
    const today = todayIso();
    await createEntry(context, alice, { text: 'Coffee with @Lena', date: '2024-05-01' });
    const people = (await call('GET /api/people', { as: alice, status: 200 })).body as { people: { id: number; name: string }[] };
    const lena = people.people.find((person) => person.name === 'Lena')!.id;
    const save = (json: Record<string, unknown>, status = 200, code?: ApiErrorCode) =>
      call('PATCH /api/people/{id}', { as: alice, params: { id: lena }, json: { name: 'Lena', ...json }, status, ...(code ? { code } : {}) });
    const reachOuts = async () => ((await call('GET /api/entries/highlights', {
      as: alice,
      query: new URLSearchParams({ today }),
      status: 200,
    })).body as { reachOuts: { id: number; reachOutDays: number; lastMentionedOn: string | null; daysSince: number | null }[] }).reachOuts;

    expect((await save({ reachOutDays: 30 })).body).toMatchObject({ id: lena, reachOutDays: 30, lastContactOn: null });
    expect(await reachOuts()).toEqual([expect.objectContaining({ id: lena, reachOutDays: 30, lastMentionedOn: '2024-05-01' })]);
    await save({ reachOutDays: 31 }, 400, 'VALIDATION_FAILED');
    await save({ lastContactOn: todayIso(3) }, 400, 'PERSON_CONTACT_IN_FUTURE');

    const contacted = await call('POST /api/people/{id}/contacted', { as: alice, params: { id: lena }, json: { today }, status: 200 });
    expect(contacted.body).toMatchObject({ id: lena, reachOutDays: 30, lastContactOn: today });
    expect(await reachOuts()).toEqual([]);
    await call('POST /api/people/{id}/contacted', { as: bob, params: { id: lena }, json: { today }, status: 404, code: 'PERSON_NOT_FOUND' });
    await call('POST /api/people/{id}/contacted', { as: alice, params: { id: lena }, json: { today: '2020-01-01' }, status: 400, code: 'VALIDATION_FAILED' });

    const download = await call('GET /api/config/download-data', { as: alice, query: { today }, status: 200, contentType: /^application\/json/ });
    expect((download.body as { people: { id: number }[] }).people).toContainEqual(
      expect.objectContaining({ id: lena, reachOutDays: 30, lastContactOn: today }),
    );
    expect((await save({ reachOutDays: null, lastContactOn: null })).body).toMatchObject({ reachOutDays: null, lastContactOn: null });
  });

  it('keeps the writer’s notes on a person, trimmed and at most 2,000 characters, in the list and the data download', async () => {
    const { alice, bob } = context;
    await createEntry(context, alice, { text: 'Dinner with @Noor', date: '2025-06-01' });
    const people = (await call('GET /api/people', { as: alice, status: 200 })).body as { people: { id: number; name: string }[] };
    const noor = people.people.find((person) => person.name === 'Noor')!.id;
    const save = (json: Record<string, unknown>, as = alice, status = 200, code?: ApiErrorCode) =>
      call('PATCH /api/people/{id}', { as, params: { id: noor }, json: { name: 'Noor', ...json }, status, ...(code ? { code } : {}) });

    expect((await save({ notes: '  Loves Japanese novels.\n' })).body).toMatchObject({ id: noor, notes: 'Loves Japanese novels.' });
    expect((await save({})).body).toMatchObject({ notes: 'Loves Japanese novels.' });
    await save({ notes: 'n'.repeat(2001) }, alice, 400, 'VALIDATION_FAILED');
    await save({ notes: 'Mine' }, bob, 404, 'PERSON_NOT_FOUND');

    const download = await call('GET /api/config/download-data', { as: alice, query: { today: todayIso() }, status: 200, contentType: /^application\/json/ });
    expect((download.body as { people: { id: number }[] }).people).toContainEqual(expect.objectContaining({ id: noor, notes: 'Loves Japanese novels.' }));
    expect((await save({ notes: '   ' })).body).toMatchObject({ notes: null });
  });

  it('keeps the groups a person belongs to, once each and trimmed, in the list and the data download', async () => {
    const { alice, bob } = context;
    await createEntry(context, alice, { text: 'Climbing with @Sami and @Yara', date: '2025-06-01' });
    const people = (await call('GET /api/people', { as: alice, status: 200 })).body as { people: { id: number; name: string }[] };
    const idOf = (name: string) => people.people.find((person) => person.name === name)!.id;
    const save = (name: string, json: Record<string, unknown>, as = alice, status = 200, code?: ApiErrorCode) =>
      call('PATCH /api/people/{id}', { as, params: { id: idOf(name) }, json: { name, ...json }, status, ...(code ? { code } : {}) });

    expect((await save('Sami', {})).body).toMatchObject({ groups: [] });
    expect((await save('Sami', { groups: [' Climbing ', 'Friends', 'climbing'] })).body).toMatchObject({ groups: ['Climbing', 'Friends'] });
    expect((await save('Yara', { groups: ['CLIMBING'] })).body).toMatchObject({ groups: ['Climbing'] });
    await save('Yara', { groups: Array.from({ length: 11 }, (_, index) => `Group ${index}`) }, alice, 400, 'VALIDATION_FAILED');
    await save('Yara', { groups: ['g'.repeat(41)] }, alice, 400, 'VALIDATION_FAILED');
    await save('Yara', { groups: null }, alice, 400, 'VALIDATION_FAILED');
    await save('Yara', { groups: ['Mine'] }, bob, 404, 'PERSON_NOT_FOUND');

    const download = await call('GET /api/config/download-data', { as: alice, query: { today: todayIso() }, status: 200, contentType: /^application\/json/ });
    expect((download.body as { people: { id: number }[] }).people).toContainEqual(expect.objectContaining({ id: idOf('Sami'), groups: ['Climbing', 'Friends'] }));
    expect((await save('Sami', { groups: [] })).body).toMatchObject({ groups: [] });
  });

  it('counts the entries that mention a person or a group month by month and year by year, with their moods', async () => {
    const { alice, bob } = context;
    const today = todayIso();
    await createEntry(context, alice, { text: 'Tea with @Iris and @Omar', date: today, mood: 5 });
    await createEntry(context, alice, { text: 'Called @Iris', date: today, mood: 2 });
    const people = (await call('GET /api/people', { as: alice, status: 200 })).body as { people: { id: number; name: string }[] };
    const iris = people.people.find((person) => person.name === 'Iris')!.id;
    const omar = people.people.find((person) => person.name === 'Omar')!.id;
    for (const [id, name] of [[iris, 'Iris'], [omar, 'Omar']] as const) {
      await call('PATCH /api/people/{id}', { as: alice, params: { id }, json: { name, groups: ['Friends'] }, status: 200 });
    }
    const thisMonth = { period: today.slice(0, 7), entries: 2, moodEntries: 2, averageMood: 3.5 };

    const person = await call('GET /api/people/{id}/mentions-over-time', { as: alice, params: { id: iris }, query: { today }, status: 200 });
    expect(person.body).toMatchObject({ entries: 2, years: [{ ...thisMonth, period: today.slice(0, 4) }] });
    expect((person.body as { months: unknown[] }).months).toHaveLength(12);
    expect((person.body as { months: unknown[] }).months.at(-1)).toEqual(thisMonth);
    await call('GET /api/people/{id}/mentions-over-time', { as: bob, params: { id: iris }, status: 404, code: 'PERSON_NOT_FOUND' });
    await call('GET /api/people/{id}/mentions-over-time', { as: alice, params: { id: iris }, query: { today: '2020-01-01' }, status: 400, code: 'VALIDATION_FAILED' });

    // The entry that mentions both counts once for their group
    const group = await call('GET /api/people/mentions-over-time', { as: alice, query: { group: ' friends ', today }, status: 200 });
    expect((group.body as { months: unknown[] }).months.at(-1)).toEqual(thisMonth);
    const bobs = await call('GET /api/people/mentions-over-time', { as: bob, query: { group: 'Friends' }, status: 200 });
    expect(bobs.body).toMatchObject({ entries: 0, years: [] });
    await call('GET /api/people/mentions-over-time', { as: alice, query: { group: '  ' }, status: 400, code: 'VALIDATION_FAILED' });

    // The most mentioned people month by month (the suite's earlier tests mention others), the most entries first
    const byMonth = await call('GET /api/people/mentions-by-month', { as: alice, query: { today }, status: 200 });
    const listed = (byMonth.body as { people: { personId: number; months: { entries: number }[] }[] }).people;
    expect(listed.length).toBeLessThanOrEqual(5);
    expect(listed).toContainEqual({ personId: iris, name: 'Iris', months: [{ month: today.slice(0, 7), entries: 2 }] });
    const totals = listed.map(({ months }) => months.reduce((sum, month) => sum + month.entries, 0));
    expect(totals).toEqual([...totals].sort((left, right) => right - left));
    await expect(call('GET /api/people/mentions-by-month', { as: bob, status: 200 })).resolves.toMatchObject({ body: { people: [] } });
    await call('GET /api/people/mentions-by-month', { as: alice, query: { today: '2020-01-01' }, status: 400, code: 'VALIDATION_FAILED' });
  });
});
