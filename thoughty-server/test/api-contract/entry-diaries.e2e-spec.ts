import { describeContract } from './contract-suite';
import type { ContractUser } from './contract-client';
import { createEntry } from './contract-fixtures';

interface ListedEntry {
  id: number;
  diary_id: number | null;
  diary_name?: string;
  also_in?: number[];
  linked?: boolean;
}

/** An entry in several diaries over HTTP (ADR 0027): alice writes in Travel and Family; bob is another writer. */
describeContract('entry-diaries', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  const diaryOf = async (as: ContractUser, name: string) =>
    ((await call('POST /api/diaries', { as, json: { name }, status: 201 })).body as { id: number }).id;
  const listed = async (as: ContractUser, diaryId: number) =>
    ((await call('GET /api/entries', { as, query: { diaryId: String(diaryId), limit: '50' }, status: 200 })).body as { entries: ListedEntry[] }).entries;

  it('shows an entry in its other diaries, chosen when written, alone or in bulk, and only by its writer', async () => {
    const { alice, bob } = context;
    const travel = await diaryOf(alice, 'Travel');
    const family = await diaryOf(alice, 'Family');
    const notes = await diaryOf(alice, 'Notes');
    const created = await call('POST /api/entries', {
      as: alice,
      json: { text: 'The coast', tags: [], diaryId: travel, alsoInDiaryIds: [family] },
      status: 201,
    });
    const trip = (created.body as { entryId: number }).entryId;
    expect((await listed(alice, family)).map((entry) => [entry.id, entry.diary_id, entry.also_in])).toEqual([[trip, travel, [family]]]);

    const set = await call('PUT /api/entries/{id}/diaries', { as: alice, params: { id: trip }, json: { diaryIds: [notes, travel] }, status: 200 });
    expect(set.body).toEqual({ diaryIds: [notes] });
    expect(await listed(alice, family)).toEqual([]);
    await call('PUT /api/entries/{id}/diaries', { as: bob, params: { id: trip }, json: { diaryIds: [] }, status: 404, code: 'ENTRY_NOT_FOUND' });
    const bobDiary = await diaryOf(bob, 'Bob only');
    await call('PUT /api/entries/{id}/diaries', { as: alice, params: { id: trip }, json: { diaryIds: [bobDiary] }, status: 404, code: 'DIARY_NOT_FOUND' });
    await call('PUT /api/entries/{id}/diaries', { as: alice, params: { id: trip }, json: { diaryIds: ['x'] }, status: 400, code: 'VALIDATION_FAILED' });

    const other = await createEntry(context, alice, { text: 'Packing list', diaryId: notes });
    const added = await call('POST /api/entries/bulk/diaries', { as: alice, json: { ids: [trip, other], diaryId: family, action: 'add' }, status: 200 });
    expect(added.body).toEqual({ success: true, affectedCount: 2, skippedCount: 0 });
    expect((await listed(alice, family)).map((entry) => entry.id).sort((a, b) => a - b)).toEqual([trip, other].sort((a, b) => a - b));
    const removed = await call('POST /api/entries/bulk/diaries', { as: alice, json: { ids: [trip, other], diaryId: family, action: 'remove' }, status: 200 });
    expect(removed.body).toEqual({ success: true, affectedCount: 2, skippedCount: 0 });
    await call('POST /api/entries/bulk/diaries', { as: bob, json: { ids: [trip], diaryId: family, action: 'add' }, status: 404, code: 'ENTRIES_NOT_FOUND' });
  });

  it('asks before deleting a diary whose entries are elsewhere too, and keeps them there when told', async () => {
    const { alice } = context;
    const plans = await diaryOf(alice, 'Plans');
    const keep = await diaryOf(alice, 'Keepsakes');
    await createEntry(context, alice, { text: 'Only in plans', diaryId: plans });
    const both = (
      (await call('POST /api/entries', { as: alice, json: { text: 'Plans and keepsakes', tags: [], diaryId: plans, alsoInDiaryIds: [keep] }, status: 201 }))
        .body as { entryId: number }
    ).entryId;

    const preview = await call('GET /api/diaries/{id}/deletion', { as: alice, params: { id: plans }, status: 200 });
    expect(preview.body).toEqual({ onlyHere: 1, alsoElsewhere: 1 });
    await call('DELETE /api/diaries/{id}', { as: alice, params: { id: plans }, status: 409, code: 'DIARY_DELETE_CHOICE_REQUIRED' });
    await call('DELETE /api/diaries/{id}', { as: alice, params: { id: plans }, query: { alsoElsewhere: 'keep' }, status: 409, code: 'DIARY_DELETE_CHOICE_REQUIRED' });
    await call('DELETE /api/diaries/{id}', { as: alice, params: { id: plans }, query: { onlyHere: 'move' }, status: 409, code: 'DIARY_DELETE_CHOICE_REQUIRED' });
    await call('DELETE /api/diaries/{id}', { as: alice, params: { id: plans }, query: { alsoElsewhere: 'everywhere' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('DELETE /api/diaries/{id}', { as: alice, params: { id: plans }, query: { onlyHere: 'trash', alsoElsewhere: 'keep' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('DELETE /api/diaries/{id}', { as: alice, params: { id: plans }, query: { onlyHere: 'bin', alsoElsewhere: 'keep' }, status: 200 });
    expect((await listed(alice, keep)).map((entry) => [entry.id, entry.diary_id, entry.also_in])).toEqual([[both, keep, []]]);
    const bin = (await call('GET /api/recycle-bin', { as: alice, status: 200 })).body as { entries: { content: string }[] };
    expect(bin.entries.map((entry) => entry.content)).toEqual(['Only in plans']);
  });

  it('shows re-imported entries in their other diaries again, creating the diaries another writer lacks', async () => {
    const { alice, bob } = context;
    const travel = await diaryOf(alice, 'Trips');
    const family = await diaryOf(alice, 'Kin');
    await call('POST /api/entries', { as: alice, json: { text: 'The coast', tags: [], diaryId: travel, alsoInDiaryIds: [family] }, status: 201 });
    // Kin's export names the entry's home among its other diaries
    const exported = await call('GET /api/io/export', { as: alice, query: { format: 'json', diaryId: String(family) }, status: 200, contentType: /^application\/json/ });
    const file = exported.text;
    expect(JSON.parse(file)).toEqual({ entries: [expect.objectContaining({ content: 'The coast', alsoIn: ['Trips'] })] });
    await call('DELETE /api/entries/all', { as: alice, status: 200 });

    const again = await call('POST /api/io/import', { as: alice, json: { content: file, skipDuplicates: true, diaryId: family }, status: 200 });
    expect(again.body).toEqual({
      success: true, importedCount: 1, skippedCount: 0, totalProcessed: 1, alsoInLinkedCount: 1, alsoInSkippedCount: 0, createdDiaries: [],
    });
    expect((await listed(alice, travel)).map((entry) => [entry.diary_id, entry.also_in])).toEqual([[family, [travel]]]);

    const theirs = await call('POST /api/io/import', { as: bob, json: { content: file }, status: 200 });
    expect(theirs.body).toMatchObject({ importedCount: 1, alsoInLinkedCount: 1, alsoInSkippedCount: 0, createdDiaries: ['Trips'] });
  });
});
