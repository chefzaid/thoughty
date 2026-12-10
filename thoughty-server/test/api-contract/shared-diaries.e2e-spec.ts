import type { AddressInfo } from 'node:net';
import { describeContract, registerWriter } from './contract-suite';
import type { ContractUser } from './contract-client';
import { createEntry, PNG_PIXEL, todayIso } from './contract-fixtures';
import { open, type OpenedSocket } from '../../src/modules/realtime/realtime.test-helpers';

interface Member {
  writer: { id: number; username: string };
  role: 'owner' | 'coWriter';
  status: 'invited' | 'active';
}

interface ListedEntry {
  id: number;
  user_id: number;
  author?: { id: number | null; username: string | null; you: boolean; formerMember: boolean };
}

/** Shared diaries over HTTP (ADR 0026): alice owns Family and shares it with bob; carol is in no diary. */
describeContract('shared-diaries', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  let carol: ContractUser;
  let family: number;

  const followEachOther = async (left: ContractUser, right: ContractUser) => {
    await call('PUT /api/follows/{userId}', { as: left, params: { userId: right.id }, status: 200 });
    await call('PUT /api/follows/{userId}', { as: right, params: { userId: left.id }, status: 200 });
  };
  const members = async (as: ContractUser) =>
    ((await call('GET /api/diaries/{diaryId}/members', { as, params: { diaryId: family }, status: 200 })).body as { members: Member[] }).members;
  const familyEntries = async (as: ContractUser) =>
    ((await call('GET /api/entries', { as, query: { diaryId: String(family), limit: '50' }, status: 200 })).body as { entries: ListedEntry[] }).entries;

  beforeAll(async () => {
    const { alice, bob } = context;
    carol = await registerWriter(context.client, 'carol_shared_diaries');
    // Only writers in the feed can be followed
    for (const writer of [alice, bob, carol]) {
      await createEntry(context, writer, { text: `${writer.username} in public`, visibility: 'public' });
    }
    await followEachOther(alice, bob);
    const made = await call('POST /api/diaries', { as: alice, json: { name: 'Family', icon: '🏡' }, status: 201 });
    family = (made.body as { id: number }).id;
  });

  it('invites a mutual follower, who accepts from the invites, and refuses anyone else', async () => {
    const { alice, bob } = context;
    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: carol.id }, status: 404, code: 'USER_NOT_FOUND' });
    await call('GET /api/diaries/{diaryId}/members', { as: carol, params: { diaryId: family }, status: 404, code: 'DIARY_NOT_FOUND' });

    const invited = await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 200 });
    expect((invited.body as { members: Member[] }).members.map((member) => [member.writer.username, member.role, member.status])).toEqual([
      [alice.username, 'owner', 'active'],
      [bob.username, 'coWriter', 'invited'],
    ]);
    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 409, code: 'SHARED_DIARY_ALREADY_MEMBER' });

    const waiting = await call('GET /api/diary-invites', { as: bob, status: 200 });
    expect((waiting.body as { invites: { diary: { id: number } }[] }).invites.map((invite) => invite.diary.id)).toEqual([family]);
    const bell = await call('GET /api/notifications', { as: bob, status: 200 });
    expect((bell.body as { notifications: { type: string; diary: { id: number } | null }[] }).notifications)
      .toContainEqual(expect.objectContaining({ type: 'diaryInvite', diary: expect.objectContaining({ id: family, name: 'Family' }) }));

    await call('POST /api/diary-invites/{diaryId}/accept', { as: carol, params: { diaryId: family }, status: 404, code: 'SHARED_DIARY_INVITE_NOT_FOUND' });
    const accepted = await call('POST /api/diary-invites/{diaryId}/accept', { as: bob, params: { diaryId: family }, status: 200 });
    expect(accepted.body).toMatchObject({ id: family, name: 'Family', owner: { id: alice.id } });
    const shared = await call('GET /api/diaries/shared', { as: bob, status: 200 });
    expect((shared.body as { id: number }[]).map((diary) => diary.id)).toEqual([family]);
    const own = await call('GET /api/diaries', { as: alice, status: 200 });
    expect((own.body as { id: number; coWriterCount: number }[]).find((diary) => diary.id === family)?.coWriterCount).toBe(1);
    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: bob, params: { diaryId: family, userId: alice.id }, status: 403, code: 'SHARED_DIARY_OWNER_ONLY' });
  });

  it('lets both write, edit and delete any entry in it, keeping each author and recording each editor', async () => {
    const { alice, bob } = context;
    const aliceEntry = await createEntry(context, alice, { text: 'Our Sunday lunch', diaryId: family });
    const bobEntry = await createEntry(context, bob, { text: 'The kids flew a kite', diaryId: family });
    await call('POST /api/entries', { as: carol, json: { text: 'Let me in', tags: [], diaryId: family }, status: 404, code: 'DIARY_NOT_FOUND' });

    expect((await familyEntries(bob)).map((entry) => [entry.id, entry.user_id, entry.author?.you])).toEqual(
      expect.arrayContaining([[aliceEntry, alice.id, false], [bobEntry, bob.id, true]]),
    );
    await call('PUT /api/entries/{id}', {
      as: bob, params: { id: aliceEntry }, json: { text: 'Our Sunday lunch, with pie', tags: [], date: todayIso(), visibility: 'private' }, status: 200,
    });
    const history = await call('GET /api/entries/{id}/history', { as: alice, params: { id: aliceEntry }, status: 200 });
    expect(history.body).toEqual([expect.objectContaining({ content: 'Our Sunday lunch', editedBy: expect.objectContaining({ id: bob.id }) })]);
    await call('PATCH /api/entries/{id}/visibility', { as: bob, params: { id: aliceEntry }, json: { visibility: 'public' }, status: 403, code: 'SHARED_DIARY_AUTHOR_ONLY' });

    // A writer outside the diary is answered as if the entry did not exist, on every entry route
    const body = { text: 'Mine now', tags: [], date: todayIso(), visibility: 'private' };
    await call('PUT /api/entries/{id}', { as: carol, params: { id: aliceEntry }, json: body, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('GET /api/entries/{id}/history', { as: carol, params: { id: aliceEntry }, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('PATCH /api/entries/{id}/favorite', { as: carol, params: { id: aliceEntry }, json: { isFavorite: true }, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('DELETE /api/entries/{id}', { as: carol, params: { id: aliceEntry }, status: 404, code: 'ENTRY_NOT_FOUND' });
    expect(await familyEntries(carol)).toEqual([]);

    await call('DELETE /api/entries/{id}', { as: bob, params: { id: aliceEntry }, status: 200 });
    const bin = await call('GET /api/recycle-bin', { as: alice, status: 200 });
    expect((bin.body as { entries: { id: number }[] }).entries.map((entry) => entry.id)).toContain(aliceEntry);
    await call('POST /api/recycle-bin/restore', { as: bob, json: { ids: [aliceEntry] }, status: 200 });
    // carol's search finds nothing of the diary
    const search = await call('GET /api/entries', { as: carol, query: { search: 'kite' }, status: 200 });
    expect((search.body as { entries: unknown[] }).entries).toEqual([]);
  });

  it('reads the shared entries in All diaries, the search, the calendar, links and backlinks, with their writers', async () => {
    const { alice, bob } = context;
    const day = todayIso();
    const bobEntry = (await familyEntries(bob)).find((entry) => entry.user_id === bob.id)!.id;
    const bobIndex = ((await call('GET /api/entries/by-date', { as: bob, query: { id: String(bobEntry) }, status: 200 })).body as {
      entry: { index: number };
    }).entry.index;
    const reply = await createEntry(context, alice, { text: `Replying to [[${day}#${bobIndex}@${bob.username}]]`, diaryId: family });
    const locked = await createEntry(context, bob, { text: 'A kite only for me', diaryId: family });
    await call('PUT /api/content-lock/pin', { as: bob, json: { pin: '2468' }, status: 200 });
    await call('PATCH /api/entries/{id}/lock', { as: bob, params: { id: locked }, json: { locked: true }, status: 200 });

    const all = (await call('GET /api/entries', { as: alice, query: { search: 'kite', limit: '50' }, status: 200 })).body as { entries: ListedEntry[] };
    expect(all.entries.map((entry) => [entry.id, entry.author?.username])).toEqual([[bobEntry, bob.username]]);
    const calendar = (await call('GET /api/entries/calendar', { as: alice, query: { month: day.slice(0, 7) }, status: 200 })).body as {
      entries: { id: number }[];
    };
    expect(calendar.entries.map((entry) => entry.id)).toEqual(expect.arrayContaining([bobEntry, reply]));
    expect(calendar.entries.map((entry) => entry.id)).not.toContain(locked);

    // A permalink and a link to bob's entry open it in the shared diary, saying who wrote it
    const lookups: Record<string, string>[] = [{ id: String(bobEntry) }, { date: day, index: String(bobIndex), author: bob.username }];
    for (const query of lookups) {
      const found = (await call('GET /api/entries/by-date', { as: alice, query, status: 200 })).body;
      expect(found).toMatchObject({ found: true, entryId: bobEntry, entry: { diary_id: family, author: { username: bob.username } } });
      expect((await call('GET /api/entries/by-date', { as: carol, query, status: 200 })).body).toMatchObject({ found: false });
    }
    expect((await call('GET /api/entries/by-date', { as: alice, query: { id: String(locked) }, status: 200 })).body).toMatchObject({ found: false });
    const backlinks = (await call('GET /api/entries/{id}/backlinks', { as: bob, params: { id: bobEntry }, status: 200 })).body as {
      backlinks: { id: number; author?: { username: string } }[];
    };
    expect(backlinks.backlinks).toEqual([expect.objectContaining({ id: reply, author: expect.objectContaining({ username: alice.username }) })]);
    await call('GET /api/entries/{id}/backlinks', { as: carol, params: { id: bobEntry }, status: 404, code: 'ENTRY_NOT_FOUND' });
  });

  it('adds and takes off a picture on another member’s entry, as that writer’s, and pushes the change to the members', async () => {
    const { alice, bob } = context;
    const { http } = context.api;
    if (!http.listening) await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
    const bobSocket: OpenedSocket = await open(baseUrl, { token: bob.accessToken });
    const carolSocket: OpenedSocket = await open(baseUrl, { token: carol.accessToken });
    const bobEntry = (await familyEntries(bob)).find((entry) => entry.user_id === bob.id)!.id;

    const picture = { field: 'file', buffer: PNG_PIXEL, filename: 'kite.png', contentType: 'image/png' };
    await call('POST /api/attachments/upload', {
      as: carol, multipart: { fields: { entryId: String(bobEntry) }, files: [picture] }, status: 404, code: 'ENTRY_NOT_FOUND',
    });
    const uploaded = (await call('POST /api/attachments/upload', {
      as: alice, multipart: { fields: { entryId: String(bobEntry) }, files: [picture] }, status: 201,
    })).body as { id: number; entry_id: number };
    expect(uploaded).toMatchObject({ entry_id: bobEntry });
    // Only which diary changed
    expect(JSON.parse(await bobSocket.next())).toEqual({ type: 'diary', diaryId: family });

    await call('DELETE /api/attachments/{id}', { as: carol, params: { id: uploaded.id }, status: 404, code: 'ATTACHMENT_NOT_FOUND' });
    await call('DELETE /api/attachments/{id}', { as: alice, params: { id: uploaded.id }, status: 200 });
    expect(JSON.parse(await bobSocket.next())).toEqual({ type: 'diary', diaryId: family });
    expect(carolSocket.messages).toEqual([]);
    bobSocket.socket.close();
    carolSocket.socket.close();
  });

  it('reads the shared entries in Highlights, comfort reads, the reader, random and open tasks, and keeps tags per writer', async () => {
    const { alice, bob } = context;
    const lastYear = `${Number(todayIso().slice(0, 4)) - 1}${todayIso().slice(4)}`;
    const memory = await createEntry(context, bob, {
      text: 'Kite day\n- [ ] Buy string', tags: ['kite', 'gratitude'], format: 'markdown', diaryId: family, date: lastYear,
    });
    const asAuthor = { username: bob.username, you: false };

    const highlights = (await call('GET /api/entries/highlights', { as: alice, query: { today: todayIso(), diaryId: String(family) }, status: 200 }))
      .body as { onThisDay: Record<string, ListedEntry[]> };
    expect(highlights.onThisDay['1']).toEqual([expect.objectContaining({ id: memory, author: expect.objectContaining(asAuthor) })]);
    const comfort = (await call('GET /api/entries/comfort-reads', { as: alice, status: 200 })).body as { entries: ListedEntry[] };
    expect(comfort.entries).toEqual([expect.objectContaining({ id: memory, author: expect.objectContaining(asAuthor) })]);
    const read = (await call('GET /api/entries/reader', { as: alice, query: { entryId: String(memory) }, status: 200 })).body as { entry: ListedEntry };
    expect(read.entry.author).toMatchObject(asAuthor);
    const random = await call('GET /api/entries/random', { as: alice, query: { diaryId: String(family), tags: 'gratitude' }, status: 200 });
    expect(random.body).toMatchObject({ id: memory });
    const tasks = (await call('GET /api/entries/open-tasks', { as: alice, status: 200 })).body as {
      tasks: { entryId: number; line: number; text: string; author?: object }[];
    };
    expect(tasks.tasks).toEqual([expect.objectContaining({ entryId: memory, author: expect.objectContaining(asAuthor) })]);
    await call('PATCH /api/entries/{id}/tasks', { as: alice, params: { id: memory }, json: { line: 1, checked: true, text: 'Buy string' }, status: 200 });

    // carol, in no shared diary, reaches none of it
    expect(((await call('GET /api/entries/comfort-reads', { as: carol, status: 200 })).body as { entries: unknown[] }).entries).toEqual([]);
    await call('GET /api/entries/reader', { as: carol, query: { entryId: String(memory) }, status: 404, code: 'ENTRY_READER_NOT_FOUND' });
    await call('PATCH /api/entries/{id}/tasks', { as: carol, params: { id: memory }, json: { line: 1, checked: false }, status: 404, code: 'ENTRY_NOT_FOUND' });

    const usage = (await call('GET /api/entries/tags', { as: alice, status: 200 })).body as { tags: { tag: string; count: number; sharedCount: number }[] };
    expect(usage.tags).toEqual(expect.arrayContaining([{ tag: 'kite', count: 0, sharedCount: 1, lifeItemCount: 0 }]));
    await call('PATCH /api/entries/tags/rename', { as: alice, json: { oldTag: 'kite', newTag: 'flight' }, status: 404, code: 'TAG_NOT_FOUND' });
    await call('DELETE /api/entries/tags', { as: alice, query: { tag: 'gratitude' }, status: 200 });
    const kept = (await call('GET /api/entries/by-date', { as: bob, query: { id: String(memory) }, status: 200 })).body as { entry: { tags: string[] } };
    expect(kept.entry.tags).toEqual(['kite', 'gratitude']);
  });

  it('makes the whole diary’s book, export and stats for its owner, a co-writer’s own copy, and leaves AI to each writer', async () => {
    const { alice, bob } = context;
    const bobsText = 'The kids flew a kite';
    const aliceEntry = (await familyEntries(alice)).find((entry) => entry.user_id === alice.id)!.id;

    const json = /^application\/json/;
    const whole = await call('GET /api/io/export', { as: alice, query: { diaryId: String(family), format: 'json' }, status: 200, contentType: json });
    const exported = (whole.body as { entries: { content: string; author?: string }[] }).entries;
    expect(exported.find((entry) => entry.content === bobsText)?.author).toBe(bob.username);
    expect(String(whole.headers['content-disposition'])).toContain('thoughty_Family_');
    const bobs = await call('GET /api/io/export', { as: bob, query: { diaryId: String(family), format: 'json' }, status: 200, contentType: json });
    const bobsOwn = (bobs.body as { entries: { content: string; author?: string }[] }).entries;
    expect(bobsOwn.length).toBeGreaterThan(0);
    expect(bobsOwn.every((entry) => entry.author === undefined && !entry.content.includes('Sunday lunch'))).toBe(true);

    const book = await call('GET /api/books/export', {
      as: alice, query: { diaryId: String(family), narrative: 'false', format: 'md' }, status: 200, contentType: /^text\/markdown/,
    });
    // Markdown escapes the writer's underscore and hyphen
    expect(book.text).toContain(`*Written by ${bob.username.replaceAll(/[_-]/g, String.raw`\$&`)}*`);
    await call('GET /api/books/export', { as: alice, query: { diaryId: String(family), format: 'md' }, status: 400, code: 'BOOK_AI_SHARED_ENTRIES' });

    const stats = (await call('GET /api/stats', { as: bob, query: { diaryId: String(family) }, status: 200 })).body as {
      writers?: { username: string; you: boolean }[];
    };
    expect(stats.writers?.map((writer) => writer.username).sort()).toEqual([alice.username, bob.username].sort());
    const allStats = (await call('GET /api/stats', { as: bob, status: 200 })).body as { writers?: unknown };
    expect(allStats.writers).toBeUndefined();

    // AI on an entry is its writer's
    await call('POST /api/ai/summarize', { as: bob, json: { entryId: aliceEntry }, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('GET /api/ai/history/{entryId}', { as: bob, params: { entryId: aliceEntry }, status: 404, code: 'ENTRY_NOT_FOUND' });

    // A co-writer imports into the diary: the entries are theirs, private
    const imported = await call('POST /api/io/import', {
      as: bob,
      json: { content: JSON.stringify({ entries: [{ date: todayIso(), content: 'Imported by bob', tags: [], visibility: 'public' }] }), diaryId: family },
      status: 200,
    });
    expect(imported.body).toMatchObject({ importedCount: 1 });
    const mine = (await familyEntries(alice)).find((entry) => entry.user_id === bob.id && entry.author?.username === bob.username);
    expect(mine).toBeDefined();
    await call('POST /api/io/import', {
      as: carol, json: { content: JSON.stringify({ entries: [{ date: todayIso(), content: 'Not mine', tags: [] }] }), diaryId: family }, status: 404, code: 'DIARY_NOT_FOUND',
    });
  });

  it('removes a member at once, keeping what they wrote with the owner, and lets an invitee decline', async () => {
    const { alice, bob } = context;
    const bobEntry = (await familyEntries(bob)).find((entry) => entry.user_id === bob.id)!.id;

    const left = await call('DELETE /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 200 });
    expect((left.body as { members: Member[] }).members.map((member) => member.role)).toEqual(['owner']);
    await call('PUT /api/entries/{id}', {
      as: bob, params: { id: bobEntry }, json: { text: 'Back', tags: [], date: todayIso(), visibility: 'private' }, status: 404, code: 'ENTRY_NOT_FOUND',
    });
    expect((await familyEntries(alice)).find((entry) => entry.id === bobEntry)).toMatchObject({
      user_id: alice.id,
      author: { id: bob.id, formerMember: true },
    });

    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 200 });
    await call('DELETE /api/diary-invites/{diaryId}', { as: bob, params: { diaryId: family }, status: 200 });
    await call('DELETE /api/diary-invites/{diaryId}', { as: bob, params: { diaryId: family }, status: 404, code: 'SHARED_DIARY_INVITE_NOT_FOUND' });
    expect((await members(alice)).map((member) => member.role)).toEqual(['owner']);

    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 200 });
    await call('POST /api/diary-invites/{diaryId}/accept', { as: bob, params: { diaryId: family }, status: 200 });
    await call('DELETE /api/diaries/{diaryId}/membership', { as: bob, params: { diaryId: family }, status: 200 });
    await call('DELETE /api/diaries/{diaryId}/membership', { as: bob, params: { diaryId: family }, status: 404, code: 'DIARY_NOT_FOUND' });
    expect((await call('GET /api/diaries/shared', { as: bob, status: 200 })).body).toEqual([]);
  });
});
