import type { DataSource } from 'typeorm';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { Diary, Entry, Setting, User } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { sharedDiaryAccessOn } from '@/modules/shared-diaries/shared-diaries.test-helpers';
import { buildTimeCapsuleBed } from '@/modules/time-capsules/time-capsules.integration.test-helpers';
import { timeCapsuleServiceOn } from '@/modules/time-capsules/time-capsules.test-helpers';
import { importDiaryLinksOn } from './import-diary-links.test-helpers';
import { IoService, type TextExportFormat } from './io.service';

const DAY = '2026-11-20';

/**
 * Re-importing a Thoughty export shows its entries again in their other diaries (ADR 0027), on PostgreSQL: ana writes
 * in Mine (her default), Travel, Notes, the locked Vault and her memoir's diary, and co-writes ben's Garden; cy has
 * only Mine and Travel. Names match the importer's diaries, missing ones are created, and every link the rules refuse
 * is counted.
 */
describePostgres('PostgreSQL import of entries in several diaries', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let bed: ReturnType<typeof buildTimeCapsuleBed>;
  let io: IoService;
  const ids = { ana: 0, ben: 0, cy: 0 };
  const diary = { mine: 0, travel: 0, notes: 0, vault: 0, memoir: 0, garden: 0 };

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const ioWith = (shared = sharedDiaryAccessOn(dataSource)) => {
    const entries = dataSource.getRepository(Entry);
    return new IoService(
      entries, dataSource.getRepository(Setting), dataSource.getRepository(Diary), dataSource.getRepository(User),
      new EntryMentionsService(entries), timeCapsuleServiceOn(dataSource), { getFileBuffer: jest.fn() } as never,
      { getConfig: async () => ({ language: 'en' }) } as never, featureFlagsWith(), shared, importDiaryLinksOn(dataSource, shared),
    );
  };
  const write = async (text: string, diaryId: number, alsoInDiaryIds?: number[]) =>
    (await bed.journal.create(ids.ana, { text, tags: ['trip'], date: DAY, diaryId, ...(alsoInDiaryIds ? { alsoInDiaryIds } : {}) })).entryId;
  const exported = async (format: TextExportFormat, diaryId?: number) => String((await io.export(ids.ana, diaryId, false, format)).content);
  /** Each of the writer's entries by its text: its home and the other diaries it is shown in. */
  const diariesOf = async (userId: number) =>
    Object.fromEntries(
      ((await query(
        `SELECT e.content, e.diary_id, COALESCE(ARRAY_AGG(x.diary_id ORDER BY x.diary_id) FILTER (WHERE x.diary_id IS NOT NULL), '{}') AS links
           FROM entries e LEFT JOIN entry_diaries x ON x.entry_id = e.id
          WHERE e.user_id = $1 AND e.deleted_at IS NULL GROUP BY e.id`,
        [userId],
      )) as { content: string; diary_id: number; links: number[] }[]).map((row) => [row.content, [Number(row.diary_id), row.links.map(Number)]]),
    );
  const diaryNamed = async (userId: number, name: string) =>
    Number(((await query('SELECT id FROM diaries WHERE user_id = $1 AND name = $2', [userId, name])) as { id: number }[])[0]?.id);

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    bed = buildTimeCapsuleBed(dataSource);
    io = ioWith();
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(`INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`, [
        name,
        `${name}@example.com`,
      ]);
    }
    const diaries = dataSource.getRepository(Diary);
    diary.mine = (await diaries.save({ userId: ids.ana, name: 'Mine', isDefault: true, position: 0 })).id;
    diary.travel = (await diaries.save({ userId: ids.ana, name: 'Travel', position: 1 })).id;
    diary.notes = (await diaries.save({ userId: ids.ana, name: 'Notes', position: 2 })).id;
    diary.vault = (await diaries.save({ userId: ids.ana, name: 'Vault', position: 3, isLocked: true })).id;
    diary.memoir = (await diaries.save({ userId: ids.ana, name: 'My life', position: 4 })).id;
    await query(`INSERT INTO memoir_programs (user_id, diary_id, delivery_weekday, next_delivery_at) VALUES ($1, $2, 1, NOW())`, [ids.ana, diary.memoir]);
    await diaries.save({ userId: ids.ben, name: 'Mine', isDefault: true, position: 0 });
    diary.garden = (await diaries.save({ userId: ids.ben, name: 'Garden', position: 1 })).id;
    await query(`INSERT INTO diary_members (diary_id, user_id, role, status) VALUES ($1, $2, 'coWriter', 'active')`, [diary.garden, ids.ana]);
    await diaries.save({ userId: ids.cy, name: 'Mine', isDefault: true, position: 0 });
    await diaries.save({ userId: ids.cy, name: 'Travel', position: 1 });
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterEach(async () => {
    await query('DELETE FROM entries');
    await query(`DELETE FROM diaries WHERE user_id = $1 AND name NOT IN ('Mine', 'Travel')`, [ids.cy]);
  });

  afterAll(async () => {
    await database?.drop();
  });

  it.each<TextExportFormat>(['json', 'md', 'txt'])('brings an entry’s other diaries back on re-importing its %s export', async (format) => {
    await write('The trip to the coast', diary.travel, [diary.notes, diary.garden]);
    await write('A quiet day at home', diary.mine);
    const file = await exported(format);
    await query('DELETE FROM entries WHERE user_id = $1', [ids.ana]);

    await expect(io.import(ids.ana, { content: file })).resolves.toEqual(expect.objectContaining({
      importedCount: 2, alsoInLinkedCount: 2, alsoInSkippedCount: 0, createdDiaries: [],
    }));
    await expect(diariesOf(ids.ana)).resolves.toEqual({
      'The trip to the coast': [diary.travel, [diary.notes, diary.garden].sort((a, b) => a - b)],
      'A quiet day at home': [diary.mine, []],
    });
  });

  it('creates the diaries another writer lacks, as private diaries of theirs', async () => {
    await write('The trip to the coast', diary.travel, [diary.notes, diary.garden]);

    const result = await io.import(ids.cy, { content: await exported('json') });

    expect(result).toEqual(expect.objectContaining({ alsoInLinkedCount: 2, alsoInSkippedCount: 0 }));
    expect([...result.createdDiaries].sort()).toEqual(['Garden', 'Notes']);
    const [notes, garden] = [await diaryNamed(ids.cy, 'Notes'), await diaryNamed(ids.cy, 'Garden')];
    await expect(diariesOf(ids.cy)).resolves.toEqual({ 'The trip to the coast': [await diaryNamed(ids.cy, 'Travel'), [notes, garden].sort((a, b) => a - b)] });
    await expect(query('SELECT visibility FROM diaries WHERE id = ANY($1::int[])', [[notes, garden]])).resolves.toEqual([
      { visibility: 'private' }, { visibility: 'private' },
    ]);
  });

  it('skips and counts each link the rules refuse, and keeps to 10 other diaries an entry', async () => {
    const many = Array.from({ length: 11 }, (_, index) => `Shelf ${index + 1}`);
    const file = JSON.stringify({
      entries: [
        // Its own home, a locked diary and the memoir's diary are refused; Notes is not
        { date: DAY, content: 'Refused three times', diary: 'Travel', alsoIn: ['Travel', 'Vault', 'My life', 'Notes'] },
        { date: DAY, content: 'From a locked home', diary: 'Vault', alsoIn: ['Notes'] },
        { date: DAY, content: 'From the memoir', diary: 'My life', alsoIn: ['Notes'] },
        { date: DAY, content: 'On many shelves', alsoIn: many },
      ],
    });

    const result = await io.import(ids.ana, { content: file });

    // The eleventh name makes no diary: no entry could go there
    expect(result).toEqual(expect.objectContaining({ importedCount: 4, alsoInLinkedCount: 11, alsoInSkippedCount: 6, createdDiaries: many.slice(0, 10) }));
    const imported = await diariesOf(ids.ana);
    expect(imported['Refused three times']).toEqual([diary.travel, [diary.notes]]);
    expect(imported['From a locked home']).toEqual([diary.vault, []]);
    expect(imported['From the memoir']).toEqual([diary.memoir, []]);
    expect(imported['On many shelves']?.[1]).toHaveLength(10);
  });

  it('leaves out a diary shared with the writer while sharing is off, and creates none in its place', async () => {
    await write('The trip to the coast', diary.travel, [diary.garden]);
    const file = await exported('json');
    await query('DELETE FROM entries WHERE user_id = $1', [ids.ana]);

    const result = await ioWith(sharedDiaryAccessOn(dataSource, { sharedDiaries: false })).import(ids.ana, { content: file });

    expect(result).toEqual(expect.objectContaining({ alsoInLinkedCount: 0, alsoInSkippedCount: 1, createdDiaries: [] }));
    await expect(diariesOf(ids.ana)).resolves.toEqual({ 'The trip to the coast': [diary.travel, []] });
  });

  it('imports one diary’s export into another, showing each entry in its other diaries, its home among them', async () => {
    await write('The trip to the coast', diary.travel, [diary.notes, diary.garden]);
    const file = await exported('json', diary.notes);
    await query('DELETE FROM entries WHERE user_id = $1', [ids.ana]);

    await expect(io.import(ids.ana, { content: file, diaryId: diary.notes })).resolves.toEqual(expect.objectContaining({
      alsoInLinkedCount: 2, alsoInSkippedCount: 0,
    }));
    await expect(diariesOf(ids.ana)).resolves.toEqual({ 'The trip to the coast': [diary.notes, [diary.travel, diary.garden].sort((a, b) => a - b)] });

    // Into Travel, the entry's old home is its new one
    await query('DELETE FROM entries WHERE user_id = $1', [ids.ana]);
    await expect(io.import(ids.ana, { content: file, diaryId: diary.travel })).resolves.toEqual(expect.objectContaining({
      alsoInLinkedCount: 1, alsoInSkippedCount: 1,
    }));
  });
});
