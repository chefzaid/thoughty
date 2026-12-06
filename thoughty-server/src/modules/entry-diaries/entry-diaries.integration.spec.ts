import { BadRequestException, ConflictException } from '@nestjs/common';
import type { DataSource, QueryRunner } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { Diary, Entry, Setting, User } from '@/database/entities';
import { EntryDiaries1792108800000 } from '@/database/migrations/1792108800000-entry-diaries';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { DiariesService } from '@/modules/diaries/diaries.service';
import { DiaryEntryTransferService } from '@/modules/diaries/diary-entry-transfer.service';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { IoService } from '@/modules/io/io.service';
import { sharedDiaryAccessOn } from '@/modules/shared-diaries/shared-diaries.test-helpers';
import { StatsCorrelationService } from '@/modules/stats/stats-correlation.service';
import { StatsGoalService } from '@/modules/stats/stats-goal.service';
import { StatsMoodService } from '@/modules/stats/stats-mood.service';
import { StatsRecordsService } from '@/modules/stats/stats-records.service';
import { StatsStreakService } from '@/modules/stats/stats-streak.service';
import { StatsTopWordsService } from '@/modules/stats/stats-top-words.service';
import { StatsWritersService } from '@/modules/stats/stats-writers.service';
import { StatsWritingTimesService } from '@/modules/stats/stats-writing-times.service';
import { StatsService } from '@/modules/stats/stats.service';
import { buildTimeCapsuleBed } from '@/modules/time-capsules/time-capsules.integration.test-helpers';
import { timeCapsuleServiceOn } from '@/modules/time-capsules/time-capsules.test-helpers';
import { EntryDiariesService } from './entry-diaries.service';
import { importDiaryLinksOn } from '@/modules/io/import-diary-links.test-helpers';
import { WritersCalendarService } from '@/modules/writers-calendar';

const DAY = '2026-11-20';

/**
 * An entry in several diaries on PostgreSQL (ADR 0027): ana writes in Mine (her default), Travel and Family. One entry
 * shows in each diary's journal, stats, goals and exports, once in All diaries; moving changes its home; the recycle
 * bin takes and gives back all its diaries together; a locked diary keeps to itself; deleting a diary asks first.
 */
describePostgres('PostgreSQL entries in several diaries', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let bed: ReturnType<typeof buildTimeCapsuleBed>;
  let entryDiaries: EntryDiariesService;
  let diariesService: DiariesService;
  let ana = 0;
  const diary = { mine: 0, travel: 0, family: 0, notes: 0 };

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const write = async (text: string, diaryId: number, alsoInDiaryIds?: number[]) =>
    (await bed.journal.create(ana, { text, tags: ['trip'], date: DAY, diaryId, ...(alsoInDiaryIds ? { alsoInDiaryIds } : {}) })).entryId;
  const listed = async (diaryId?: number) =>
    (await bed.journal.getEntries(ana, { limit: 50, ...(diaryId ? { diaryId } : {}) })).entries;
  const idsIn = async (diaryId?: number) => (await listed(diaryId)).map((entry) => entry.id).sort((a, b) => a - b);
  const links = async (entryId: number) =>
    ((await query('SELECT diary_id FROM entry_diaries WHERE entry_id = $1 ORDER BY diary_id', [entryId])) as { diary_id: number }[]).map(
      (row) => Number(row.diary_id),
    );
  const inMigration = async (work: (queryRunner: QueryRunner) => Promise<void>): Promise<void> => {
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.startTransaction();
    try {
      await work(queryRunner);
      await queryRunner.commitTransaction();
    } finally {
      await queryRunner.release();
    }
  };

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    bed = buildTimeCapsuleBed(dataSource);
    entryDiaries = new EntryDiariesService(dataSource, sharedDiaryAccessOn(dataSource));
    diariesService = new DiariesService(dataSource.getRepository(Diary), new DiaryEntryTransferService(dataSource.getRepository(Entry)));
    [{ id: ana }] = await query(`INSERT INTO users (username, email, auth_provider) VALUES ('ana', 'ana@example.com', 'local') RETURNING id`);
    const diaries = dataSource.getRepository(Diary);
    diary.mine = (await diaries.save({ userId: ana, name: 'Mine', isDefault: true, position: 0 })).id;
    diary.travel = (await diaries.save({ userId: ana, name: 'Travel', position: 1, goalType: 'entries_per_week', goalTarget: 2 })).id;
    diary.family = (await diaries.save({ userId: ana, name: 'Family', position: 2, goalType: 'entries_per_week', goalTarget: 2 })).id;
    diary.notes = (await diaries.save({ userId: ana, name: 'Notes', position: 3 })).id;
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  afterEach(async () => {
    await query('UPDATE diaries SET is_locked = false WHERE user_id = $1', [ana]);
    await query('DELETE FROM entries WHERE user_id = $1', [ana]);
  });

  it('shows one entry in each of its diaries, once in All diaries, with its other diaries on the writer’s card', async () => {
    const trip = await write('The trip to the coast', diary.travel, [diary.family]);
    const home = await write('A quiet day at home', diary.mine);

    expect(await idsIn(diary.travel)).toEqual([trip]);
    expect(await idsIn(diary.family)).toEqual([trip]);
    expect(await idsIn(diary.mine)).toEqual([home]);
    expect(await idsIn()).toEqual([home, trip].sort((a, b) => a - b));
    expect((await bed.journal.getEntries(ana, { limit: 50 })).total).toBe(2);
    const card = (await listed(diary.family)).find((entry) => entry.id === trip);
    expect(card).toMatchObject({ diary_id: diary.travel, diary_name: 'Travel', also_in: [diary.family] });
    expect(card?.linked).toBeUndefined();

    // A link to its home is never kept, and the composer's choice is checked before the entry is written
    await query('INSERT INTO entry_diaries (entry_id, diary_id) VALUES ($1, $2)', [trip, diary.travel]);
    expect(await links(trip)).toEqual([diary.family]);
    const tooMany = Array.from({ length: 11 }, (_, index) => 100_000 + index);
    await expectApiError(write('Everywhere', diary.mine, tooMany), BadRequestException, 'ENTRY_DIARIES_LIMIT');
    expect(await idsIn()).toEqual([home, trip].sort((a, b) => a - b));
  });

  it('changes an entry’s other diaries, alone or in bulk, and moves its home without a redundant link', async () => {
    const trip = await write('The trip to the coast', diary.travel);
    const other = await write('Packing list', diary.mine);

    await expect(entryDiaries.set(ana, trip, [diary.family, diary.travel, diary.notes, diary.family])).resolves.toEqual([diary.family, diary.notes]);
    expect(await links(trip)).toEqual([diary.family, diary.notes]);
    await expect(entryDiaries.set(ana, trip, [diary.notes])).resolves.toEqual([diary.notes]);
    expect(await idsIn(diary.family)).toEqual([]);

    await expect(entryDiaries.bulk(ana, { ids: [trip, other], diaryId: diary.family, action: 'add' })).resolves.toEqual({
      success: true, affectedCount: 2, skippedCount: 0,
    });
    // Already there: skipped, not doubled
    await expect(entryDiaries.bulk(ana, { ids: [trip], diaryId: diary.family, action: 'add' })).resolves.toMatchObject({ affectedCount: 0, skippedCount: 1 });
    await expect(entryDiaries.bulk(ana, { ids: [trip, other], diaryId: diary.mine, action: 'add' })).resolves.toMatchObject({ affectedCount: 1, skippedCount: 1 });
    expect(await idsIn(diary.family)).toEqual([trip, other].sort((a, b) => a - b));

    // Moving the trip to Family: its home changes, the link to Family goes as redundant, the others stay
    await bed.journal.bulkOperation(ana, { ids: [trip], action: 'move', diaryId: diary.family });
    expect(await links(trip)).toEqual([diary.mine, diary.notes]);
    expect((await listed(diary.travel)).map((entry) => entry.id)).toEqual([]);
    expect((await listed(diary.notes)).map((entry) => entry.id)).toEqual([trip]);

    await expect(entryDiaries.bulk(ana, { ids: [trip, other], diaryId: diary.mine, action: 'remove' })).resolves.toMatchObject({ affectedCount: 1, skippedCount: 1 });
    expect(await links(trip)).toEqual([diary.notes]);
  });

  it('counts the entry in each diary’s stats and goal, and once in the stats and streak of all diaries', async () => {
    await write('The trip to the coast', diary.travel, [diary.family]);
    await write('Another day away', diary.travel);
    const entries = dataSource.getRepository(Entry);
    const stats = new StatsService(
      entries,
      { analyze: jest.fn().mockResolvedValue(null) } as never,
      new StatsCorrelationService(entries),
      new StatsMoodService(entries),
      new StatsGoalService(dataSource.getRepository(Diary), entries, new WritersCalendarService(dataSource)),
      new StatsWritingTimesService(entries),
      new StatsRecordsService(entries),
      new StatsTopWordsService(entries),
      new StatsWritersService(entries),
      sharedDiaryAccessOn(dataSource),
    );

    expect((await stats.getStats(ana, diary.travel, DAY)).totalThoughts).toBe(2);
    expect((await stats.getStats(ana, diary.family, DAY)).totalThoughts).toBe(1);
    const all = await stats.getStats(ana, undefined, DAY);
    expect(all.totalThoughts).toBe(2);
    expect(all.goals?.map((goal) => [goal.diaryName, goal.progress])).toEqual([['Travel', 2], ['Family', 1]]);
    const streak = await new StatsStreakService(entries).getStreak(ana, diary.family, DAY);
    expect(streak.currentStreak).toBe(1);
  });

  it('keeps a locked diary to itself, and brings its links back when it is unlocked', async () => {
    const trip = await write('The trip to the coast', diary.travel, [diary.family]);
    const vaulted = await write('Kept in the notes', diary.notes);

    await query('UPDATE diaries SET is_locked = true WHERE id = $1', [diary.travel]);
    expect(await idsIn(diary.family)).toEqual([]);
    expect(await links(trip)).toEqual([diary.family]);
    await expectApiError(entryDiaries.bulk(ana, { ids: [vaulted], diaryId: diary.travel, action: 'add' }), ConflictException, 'ENTRY_DIARIES_LOCKED');
    await expectApiError(write('Into the vault', diary.mine, [diary.travel]), ConflictException, 'ENTRY_DIARIES_LOCKED');
    // A locked home's entry is never shown elsewhere
    await expect(entryDiaries.bulk(ana, { ids: [trip], diaryId: diary.notes, action: 'add' })).resolves.toMatchObject({ affectedCount: 0, skippedCount: 1 });

    await query('UPDATE diaries SET is_locked = false WHERE id = $1', [diary.travel]);
    expect(await idsIn(diary.family)).toEqual([trip]);
    // A diary locked after the link: it shows nothing of another home while locked
    await query('UPDATE diaries SET is_locked = true WHERE id = $1', [diary.family]);
    expect(await idsIn(diary.family)).toEqual([]);
    expect(await idsIn(diary.travel)).toEqual([trip]);
  });

  it('sends the entry to the recycle bin from all its diaries together, and brings every link back on restore', async () => {
    const trip = await write('The trip to the coast', diary.travel, [diary.family, diary.notes]);

    await bed.journal.delete(ana, trip);
    expect(await idsIn(diary.family)).toEqual([]);
    expect(await idsIn(diary.travel)).toEqual([]);
    await bed.bin.restore(ana, [trip]);
    expect(await idsIn(diary.family)).toEqual([trip]);
    expect(await idsIn(diary.notes)).toEqual([trip]);

    // Deleting all entries of Family deletes those homed there, and takes the others out of it
    const familyOnly = await write('Grandma’s birthday', diary.family);
    await bed.journal.deleteAll(ana, diary.family);
    expect(await idsIn(diary.family)).toEqual([]);
    expect(await idsIn(diary.travel)).toEqual([trip]);
    expect((await bed.bin.list(ana)).entries.map((entry) => entry.id)).toEqual([familyOnly]);
  });

  it('asks before deleting a diary whose entries are elsewhere too, and keeps or deletes them as chosen', async () => {
    const diaries = dataSource.getRepository(Diary);
    const plan = async () => (await diaries.save({ userId: ana, name: `Plans ${Date.now()}`, position: 9 })).id;
    let plans = await plan();
    const only = await write('Only in plans', plans);
    const shown = await write('Homed in plans, shown in Family and Notes', plans, [diary.notes, diary.family]);
    const visiting = await write('Homed in Travel, shown in plans', diary.travel, [plans]);

    await expect(diariesService.deletionPreview(ana, plans)).resolves.toEqual({ onlyHere: 1, alsoElsewhere: 2 });
    await expectApiError(diariesService.delete(ana, plans), ConflictException, 'DIARY_DELETE_CHOICE_REQUIRED');
    // Each kind of entry needs its own answer
    await expectApiError(diariesService.delete(ana, plans, { alsoElsewhere: 'keep' }), ConflictException, 'DIARY_DELETE_CHOICE_REQUIRED');
    await expectApiError(diariesService.delete(ana, plans, { onlyHere: 'move' }), ConflictException, 'DIARY_DELETE_CHOICE_REQUIRED');
    expect(await idsIn(plans)).toEqual([only, shown, visiting].sort((a, b) => a - b));

    await diariesService.delete(ana, plans, { onlyHere: 'move', alsoElsewhere: 'keep' });
    const homes = (await query('SELECT id, diary_id FROM entries WHERE id = ANY($1::int[]) ORDER BY id', [[only, shown, visiting]])) as {
      id: number; diary_id: number;
    }[];
    // The only-here entry goes to the default diary; the other takes the first of its own diaries in order (Family)
    expect(homes.map((row) => Number(row.diary_id))).toEqual([diary.mine, diary.family, diary.travel]);
    expect(await links(shown)).toEqual([diary.notes]);
    expect(await links(visiting)).toEqual([]);

    plans = await plan();
    const gone = await write('Homed in plans again', plans, [diary.notes]);
    const goneToo = await write('Homed in Travel, in plans again', diary.travel, [plans]);
    await diariesService.delete(ana, plans, { alsoElsewhere: 'delete' });
    expect((await bed.bin.list(ana)).entries.map((entry) => entry.id).sort((a, b) => a - b)).toEqual([gone, goneToo]);
    await bed.bin.restore(ana, [gone]);
    expect((await listed(diary.notes)).map((entry) => [entry.id, entry.diary_id])).toEqual(
      expect.arrayContaining([[gone, diary.mine]]),
    );

    // Entries only in the diary go to the recycle bin when asked, and a restore finds the default diary
    plans = await plan();
    const binned = await write('Only in plans, then binned', plans);
    const kept = await write('Homed in plans, kept in Notes', plans, [diary.notes]);
    await diariesService.delete(ana, plans, { onlyHere: 'bin', alsoElsewhere: 'keep' });
    expect((await bed.bin.list(ana)).entries.map((entry) => entry.id)).toContain(binned);
    expect(await idsIn(diary.notes)).toContain(kept);
    await bed.bin.restore(ana, [binned]);
    expect((await listed(diary.mine)).map((entry) => [entry.id, entry.diary_id])).toEqual(expect.arrayContaining([[binned, diary.mine]]));
  });

  it('lists every diary of an entry in its exports', async () => {
    await write('The trip to the coast', diary.travel, [diary.family]);
    const entries = dataSource.getRepository(Entry);
    const config = { getConfig: async () => ({ language: 'en' }) };
    const io = new IoService(
      entries, dataSource.getRepository(Setting), dataSource.getRepository(Diary), dataSource.getRepository(User),
      new EntryMentionsService(entries), timeCapsuleServiceOn(dataSource), { getFileBuffer: jest.fn() } as never, config as never,
      featureFlagsWith(), sharedDiaryAccessOn(dataSource), importDiaryLinksOn(dataSource),
    );

    const all = JSON.parse(String((await io.export(ana, undefined, false, 'json')).content)) as { entries: Record<string, unknown>[] };
    expect(all.entries).toEqual([expect.objectContaining({ diary: 'Travel', alsoIn: ['Family'] })]);
    const family = JSON.parse(String((await io.export(ana, diary.family, false, 'json')).content)) as { entries: Record<string, unknown>[] };
    expect(family.entries).toEqual([expect.objectContaining({ alsoIn: ['Travel'] })]);
    expect(String((await io.export(ana, diary.travel, false, 'md')).content)).toContain('**Also in:** Family');
    expect(String((await io.export(ana, undefined, false, 'csv')).content)).toContain('also_in');
  });

  it('rolls the links back and applies them again', async () => {
    const migration = new EntryDiaries1792108800000();
    await inMigration((queryRunner) => migration.down(queryRunner));
    await expect(query(`SELECT to_regclass('entry_diaries') AS present`)).resolves.toEqual([{ present: null }]);
    await inMigration((queryRunner) => migration.up(queryRunner));
    const trip = await write('The trip to the coast', diary.travel, [diary.family]);
    expect(await idsIn(diary.family)).toEqual([trip]);
  });
});
