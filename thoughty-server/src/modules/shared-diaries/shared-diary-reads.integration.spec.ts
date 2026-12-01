import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import type { DataSource } from 'typeorm';
import { Diary, Entry } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { AiSemanticSearchService } from '@/modules/ai/ai-semantic-search.service';
import { modelDefaultsWith } from '@/modules/ai/ai-model-defaults.test-helpers';
import { buildTimeCapsuleBed } from '@/modules/time-capsules/time-capsules.integration.test-helpers';
import { DiaryInvitesService } from './diary-invites.service';
import { DiaryMembersService } from './diary-members.service';
import { sharedDiaryAccessOn } from './shared-diaries.test-helpers';

const DAY = '2026-11-20';

/**
 * The journal-wide reads of shared diaries on PostgreSQL (ADR 0026, slice 2): All diaries, the word and meaning
 * searches, the calendar and its days, permalinks, `[[date#n]]` links and backlinks hold the other members' entries of
 * the diaries shared with the reader, and never another member's sealed or locked entry, a blocked writer's, or an entry
 * of a diary the reader left. ana owns Family, shared with ben and dee; dee blocked ben; eve left Trip, ana's.
 */
describePostgres('PostgreSQL reads across shared diaries', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let bed: ReturnType<typeof buildTimeCapsuleBed>;
  const ids = { ana: 0, ben: 0, dee: 0, eve: 0 };
  const diaries = { family: 0, trip: 0 };
  const written: Record<string, number> = {};
  const originalFetch = globalThis.fetch;

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const write = async (name: string, userId: number, diaryId: number, text: string, extra: Record<string, unknown> = {}) => {
    written[name] = (await bed.journal.create(userId, { text, tags: ['kite'], date: DAY, diaryId, ...extra })).entryId;
  };
  const contentsOf = (entries: Array<{ content: string }>) => entries.map((entry) => entry.content).sort();
  const listed = async (userId: number, query: Record<string, unknown> = {}) =>
    (await bed.journal.getEntries(userId, { limit: 50, ...query })).entries;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    bed = buildTimeCapsuleBed(dataSource);
    const members = new DiaryMembersService(dataSource, appSettingsWith());
    const invites = new DiaryInvitesService(dataSource, members);
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      );
      await dataSource.getRepository(Diary).save({ userId: ids[name], name: 'Mine', isDefault: true, position: 0 });
      if (name !== 'ana') {
        await query(
          `INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved'), ($2, $1, 'approved')`,
          [ids.ana, ids[name]],
        );
      }
    }
    diaries.family = (await dataSource.getRepository(Diary).save({ userId: ids.ana, name: 'Family', position: 1 })).id;
    diaries.trip = (await dataSource.getRepository(Diary).save({ userId: ids.ana, name: 'Trip', position: 2 })).id;
    for (const [diaryId, coWriters] of [[diaries.family, [ids.ben, ids.dee]], [diaries.trip, [ids.eve]]] as const) {
      for (const coWriter of coWriters) {
        await members.invite(ids.ana, diaryId, coWriter);
        await invites.accept(coWriter, diaryId);
      }
    }

    await write('ana', ids.ana, diaries.family, 'Ana flew the kite');
    await write('ben', ids.ben, diaries.family, 'Ben mended the kite, see [[2026-11-20@ana]]');
    await write('benLocked', ids.ben, diaries.family, 'Ben locked kite thoughts');
    await query('UPDATE entries SET is_locked = true WHERE id = $1', [written.benLocked]);
    await write('benSealed', ids.ben, diaries.family, 'Ben sealed kite letter', {
      seal: { opensOn: `${new Date().getFullYear() + 5}-01-01`, timeZone: 'UTC' },
    });
    await write('dee', ids.dee, diaries.family, 'Dee told a kite story, after [[2026-11-20@ana]]');
    await write('benOwn', ids.ben, 0, 'Ben kite at home');
    await write('trip', ids.ana, diaries.trip, 'Ana kite on the trip');
    // dee blocks ben: they stay in ana's diary, and no longer reach each other's entries there
    await query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [ids.dee, ids.ben]);
    await members.leave(ids.eve, diaries.trip);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    globalThis.fetch = originalFetch;
    delete process.env.OPENROUTER_API_KEY;
    await database?.drop();
  });

  it('lists All diaries and the word search with the shared diaries’ entries and their writers, nothing withheld', async () => {
    const all = await listed(ids.ana);
    expect(contentsOf(all)).toEqual([
      'Ana flew the kite',
      'Ana kite on the trip',
      'Ben mended the kite, see [[2026-11-20@ana]]',
      'Dee told a kite story, after [[2026-11-20@ana]]',
    ]);
    expect(all.find((entry) => entry.id === written.ben)?.author).toMatchObject({ username: 'ben', you: false });
    expect(all.find((entry) => entry.id === written.ana)?.author).toMatchObject({ username: 'ana', you: true });
    // Trip has no co-writer left: its entries say nothing of who wrote them
    expect(all.find((entry) => entry.id === written.trip)?.author).toBeUndefined();

    expect(contentsOf(await listed(ids.ana, { search: 'kite' }))).toEqual(contentsOf(all));
    // ben's own locked entry is left out of a search while the request is not unlocked, as before
    expect(contentsOf(await listed(ids.ben, { search: 'kite' }))).toEqual([
      'Ana flew the kite',
      'Ben kite at home',
      'Ben mended the kite, see [[2026-11-20@ana]]',
    ]);
    expect(contentsOf(await listed(ids.ben)).filter((content) => content.startsWith('Dee'))).toEqual([]);
    expect(contentsOf(await listed(ids.dee, { search: 'kite' }))).toEqual(['Ana flew the kite', 'Dee told a kite story, after [[2026-11-20@ana]]']);
    expect(contentsOf(await listed(ids.dee))).toEqual(['Ana flew the kite', 'Dee told a kite story, after [[2026-11-20@ana]]']);
    // eve left Trip: nothing of it is hers to read any more
    expect(await listed(ids.eve)).toEqual([]);
    const searched = await listed(ids.ana, { search: 'mended' });
    expect(searched.map((entry) => [entry.author?.username, entry.search_matches])).toEqual([['ben', ['mended']]]);
  });

  it('reads the calendar, its days, and the years and months to jump to with the shared entries only', async () => {
    const titlesOf = async (userId: number) =>
      (await bed.journal.getCalendarMonth(userId, { month: '2026-11' })).entries.map((entry) => entry.snippet).sort();

    expect(await titlesOf(ids.dee)).toEqual(['Ana flew the kite', 'Dee told a kite story, after [[2026-11-20@ana]]']);
    expect((await titlesOf(ids.ana)).filter((snippet) => /locked|sealed/.test(snippet))).toEqual([]);
    expect(await titlesOf(ids.eve)).toEqual([]);
    expect(await bed.journal.getDates(ids.eve)).toEqual({ dates: [] });
    expect(await bed.journal.getDates(ids.dee)).toEqual({ dates: [DAY] });
    await expect(bed.journal.getFirstEntry(ids.dee, { year: 2026, month: 11, diaryId: diaries.family })).resolves.toMatchObject({
      found: true,
      months: ['2026-11'],
    });
    await expect(bed.journal.getFirstEntry(ids.eve, { year: 2026 })).resolves.toEqual({ found: false, years: [], months: [] });
  });

  it('opens a permalink to another member’s entry in their shared diary, and never a withheld one', async () => {
    const opened = await bed.journal.getEntryByDate(ids.ana, { id: written.ben });
    expect(opened).toMatchObject({ found: true, entryId: written.ben, entry: { diary_id: diaries.family, author: { username: 'ben' } } });
    // The writer's own entry outside a shared diary says nothing of who wrote it
    expect((await bed.journal.getEntryByDate(ids.ben, { id: written.benOwn })).entry).not.toHaveProperty('author');

    for (const [reader, entryId] of [
      [ids.ana, written.benLocked],
      [ids.ana, written.benSealed],
      [ids.dee, written.ben],
      [ids.ben, written.dee],
      [ids.eve, written.trip],
    ]) {
      await expect(bed.journal.getEntryByDate(reader, { id: entryId })).resolves.toMatchObject({ found: false });
    }
  });

  it('follows a `[[date#n@writer]]` link to that member’s entry, and finds no withheld one', async () => {
    const indexOf = async (entryId: number) => (await dataSource.getRepository(Entry).findOneByOrFail({ id: entryId })).index;
    await expect(bed.journal.getEntryByDate(ids.dee, { date: DAY, index: 1, author: 'ana' })).resolves.toMatchObject({
      found: true,
      entryId: written.ana,
    });
    // Without a writer, the reader's own entry of that day and number
    await expect(bed.journal.getEntryByDate(ids.dee, { date: DAY, index: 1 })).resolves.toMatchObject({ entryId: written.dee });
    for (const [reader, author, entryId] of [
      [ids.ana, 'ben', written.benLocked],
      [ids.ana, 'ben', written.benSealed],
      [ids.dee, 'ben', written.ben],
      [ids.eve, 'ana', written.trip],
    ] as const) {
      await expect(bed.journal.getEntryByDate(reader, { date: DAY, index: await indexOf(entryId), author })).resolves.toMatchObject({
        found: false,
      });
    }
  });

  it('lists the backlinks of a member’s entry from every member it may reach, and none withheld', async () => {
    const backlinksOf = async (userId: number) =>
      (await bed.journal.getBacklinks(userId, written.ana)).backlinks.map((link) => [link.id, link.author?.username]).sort();

    expect(await backlinksOf(ids.ana)).toEqual([[written.ben, 'ben'], [written.dee, 'dee']].sort());
    expect(await backlinksOf(ids.ben)).toEqual([[written.ben, 'ben']]);
    expect(await backlinksOf(ids.dee)).toEqual([[written.dee, 'dee']]);
    await expect(bed.journal.getBacklinks(ids.eve, written.trip)).rejects.toMatchObject({ status: 404 });
    await expect(bed.journal.getBacklinks(ids.ana, written.benLocked)).rejects.toMatchObject({ status: 404 });
  });

  it('searches by meaning across the shared diaries, sending the provider nothing withheld', async () => {
    const sent: string[][] = [];
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-server';
    globalThis.fetch = (async (_url: string, init: { body: string }) => {
      const { input } = JSON.parse(init.body) as { input: string[] };
      sent.push(input);
      return { ok: true, json: async () => ({ data: input.map((_text, index) => ({ index, embedding: [1, index] })) }) };
    }) as never;
    const search = new AiSemanticSearchService(
      dataSource.getRepository(Entry),
      { getDecryptedConfig: async () => '' } as never,
      modelDefaultsWith(),
      undefined,
      sharedDiaryAccessOn(dataSource),
    );

    const forAna = await search.search(ids.ana, { query: 'kites' });
    expect(forAna.analyzedEntries).toBe(4);
    const forBen = await search.search(ids.ben, { query: 'kites', diaryId: diaries.family });
    expect(forBen.matches.map((match) => match.entryId).sort()).toEqual([written.ana, written.ben].sort());
    await search.search(ids.dee, { query: 'kites' });
    await search.search(ids.eve, { query: 'kites' });

    const texts = sent.flatMap((input) => input.slice(1));
    expect(texts.filter((text) => /locked|sealed/.test(text))).toEqual([]);
    // ben's search never sent dee's entry, nor dee's ben's
    expect(sent[1]!.some((text) => text.includes('Dee'))).toBe(false);
    expect(sent[2]!.some((text) => text.includes('Ben'))).toBe(false);
    // eve left Trip: her search sent nothing at all
    expect(sent).toHaveLength(3);
  });
});
