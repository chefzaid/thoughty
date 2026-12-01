import { leaveSharedDiariesOfDeletedAccount, leaveSharedDiary, partBlockedWriters, returnCoWritersEntries } from './shared-diary-departure';

/** A transaction manager answering each statement by the first rule whose text it holds, `[]` otherwise. */
function managerAnswering(rules: Array<[string, unknown]>) {
  return {
    query: jest.fn(async (sql: string) => rules.find(([text]) => sql.includes(text))?.[1] ?? []),
  };
}

const statements = (manager: { query: jest.Mock }) => manager.query.mock.calls.map(([sql, parameters]) => [sql as string, parameters]);

describe('shared diary departures', () => {
  it('hands a leaving co-writer’s entries to the owner, private, remembering who wrote them, and keeps their own', async () => {
    const manager = managerAnswering([
      ['FOR UPDATE', [{ user_id: 1 }]],
      ['SELECT id, to_char', [{ id: 30, date: '2026-11-20' }, { id: 31, date: '2026-11-20' }]],
    ]);

    await leaveSharedDiary(manager as never, 7, 2);

    const done = statements(manager);
    // A sealed capsule, a locked entry and a memoir answer go to the writer's default diary first
    expect(done[1][0]).toContain('e.sealed_until IS NOT NULL OR e.is_locked');
    expect(done[1][0]).toContain('memoir_answers');
    expect(done[1][1]).toEqual([7, 2]);
    for (const table of ['entry_readers', 'entry_reader_lists', 'share_links', 'shared_ai_chats', 'ai_chat_histories', 'entry_people', 'time_capsules']) {
      expect(done).toContainEqual([`DELETE FROM ${table} WHERE entry_id = ANY($1::int[])`, [[30, 31]]]);
    }
    expect(done).toContainEqual(['UPDATE attachments SET user_id = $2 WHERE entry_id = ANY($1::int[])', [[30, 31], 1]]);
    expect(done).toContainEqual(['UPDATE entry_revisions SET user_id = $2 WHERE entry_id = ANY($1::int[])', [[30, 31], 1]]);
    const handed = done.find(([sql]) => sql.includes('by_former_member = true'))!;
    expect(handed[0]).toContain("visibility = 'private'");
    expect(handed[0]).toContain('location_name = NULL');
    expect(handed[1]).toEqual([[30, 31], 1, 2]);
    expect(done).toContainEqual([expect.stringContaining('row_number() OVER (PARTITION BY date'), [2, ['2026-11-20']]]);
    expect(done.at(-1)).toEqual(['DELETE FROM diary_members WHERE diary_id = $1 AND user_id = $2', [7, 2]]);
  });

  it('only takes the membership of a writer who left nothing, and nothing of a diary that is gone or the owner’s own', async () => {
    const empty = managerAnswering([['FOR UPDATE', [{ user_id: 1 }]]]);
    await leaveSharedDiary(empty as never, 7, 2);
    expect(statements(empty).some(([sql]) => sql.includes('by_former_member'))).toBe(false);
    expect(statements(empty).at(-1)?.[0]).toContain('DELETE FROM diary_members');

    const gone = managerAnswering([]);
    await leaveSharedDiary(gone as never, 7, 2);
    expect(gone.query).toHaveBeenCalledTimes(1);

    const owner = managerAnswering([['FOR UPDATE', [{ user_id: 2 }]]]);
    await leaveSharedDiary(owner as never, 7, 2);
    expect(owner.query).toHaveBeenCalledTimes(1);
  });

  it('gives co-writers their entries back in their own default diaries before the owner deletes a diary', async () => {
    const manager = managerAnswering([]);
    await returnCoWritersEntries(manager as never, 7);
    expect(statements(manager)).toEqual([[expect.stringContaining('d.user_id = e.user_id AND d.is_default'), [7]]]);
  });

  it('takes a deleted account out of every shared diary, both as owner and as co-writer', async () => {
    const manager = managerAnswering([['SELECT DISTINCT m.diary_id', [{ diary_id: 7 }]]]);

    await leaveSharedDiariesOfDeletedAccount(manager as never, 1);

    const done = statements(manager);
    expect(done[1]).toEqual([expect.stringContaining('e.user_id <> (SELECT owner.user_id'), [7]]);
    expect(done[2]).toEqual(['DELETE FROM diary_members WHERE diary_id = $1', [7]]);
    expect(done[3]).toEqual([expect.stringContaining('e.diary_id IN (SELECT m.diary_id FROM diary_members m WHERE m.user_id = $1)'), [1]]);
    expect(done[4]).toEqual(['DELETE FROM diary_members WHERE user_id = $1', [1]]);
  });

  it('parts two writers a block comes between in each other’s diaries', async () => {
    const manager = managerAnswering([
      ['FROM diary_members m JOIN diaries d', [{ diary_id: 7, user_id: 2 }, { diary_id: 8, user_id: 1 }]],
      ['FOR UPDATE', [{ user_id: 99 }]],
    ]);

    await partBlockedWriters(manager as never, 1, 2);

    const removed = statements(manager).filter(([sql]) => sql.startsWith('DELETE FROM diary_members'));
    expect(removed.map(([, parameters]) => parameters)).toEqual([[7, 2], [8, 1]]);
  });
});
