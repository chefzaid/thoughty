import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { ContentLockedException } from '@/common/content-lock';
import { activityFor, notifyRealtime } from '@/common/realtime/realtime-events';
import { Diary, Entry } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { startRealtimeOnPostgres, type RealtimeOnPostgres } from '@/modules/realtime/realtime-postgres.test-helpers';
import type { OpenedSocket } from '@/modules/realtime/realtime.test-helpers';
import { DiaryInvitesService } from '@/modules/shared-diaries/diary-invites.service';
import { DiaryMembersService } from '@/modules/shared-diaries/diary-members.service';
import { sharedDiaryAccessOn } from '@/modules/shared-diaries/shared-diaries.test-helpers';
import { StatsCorrelationService } from '@/modules/stats/stats-correlation.service';
import { StatsGoalService } from '@/modules/stats/stats-goal.service';
import { StatsMoodService } from '@/modules/stats/stats-mood.service';
import { StatsRecordsService } from '@/modules/stats/stats-records.service';
import { StatsTopWordsService } from '@/modules/stats/stats-top-words.service';
import { StatsWritersService } from '@/modules/stats/stats-writers.service';
import { StatsWritingTimesService } from '@/modules/stats/stats-writing-times.service';
import { StatsService } from '@/modules/stats/stats.service';
import { buildTimeCapsuleBed } from '@/modules/time-capsules/time-capsules.integration.test-helpers';
import { EntryDiariesService } from './entry-diaries.service';
import { WritersCalendarService } from '@/modules/writers-calendar';

const DAY = '2026-11-20';

/**
 * An entry in several diaries meets shared diaries on PostgreSQL (ADR 0027): ana owns Family, shared with ben; Travel
 * and Vault are ana's own; cy is in no diary. An entry ana shows in Family from a private home is read there by ben,
 * never worked on, and never names its home; ben's own entry shown in Family reaches ana only there, until he
 * leaves. Locked and sealed entries and locked homes never reach Family.
 */
describePostgres('PostgreSQL entries shown in shared diaries', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let bed: ReturnType<typeof buildTimeCapsuleBed>;
  let entryDiaries: EntryDiariesService;
  let members: DiaryMembersService;
  let invites: DiaryInvitesService;
  let realtime: RealtimeOnPostgres;
  const ids = { ana: 0, ben: 0, cy: 0 };
  const diary = { anaMine: 0, travel: 0, vault: 0, family: 0, benMine: 0, benPrivate: 0 };
  const opened: OpenedSocket[] = [];

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const write = async (userId: number, text: string, diaryId: number, extra: Record<string, unknown> = {}) =>
    (await bed.journal.create(userId, { text, tags: ['trip'], date: DAY, diaryId, ...extra })).entryId;
  const listed = async (userId: number, extra: Record<string, unknown> = {}) =>
    (await bed.journal.getEntries(userId, { limit: 50, ...extra })).entries;
  const idsOf = (entries: Array<{ id: number }>) => entries.map((entry) => entry.id).sort((a, b) => a - b);
  const share = async () => {
    await members.invite(ids.ana, diary.family, ids.ben);
    await invites.accept(ids.ben, diary.family);
  };
  const statsFor = () => {
    const entries = dataSource.getRepository(Entry);
    return new StatsService(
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
  };

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    bed = buildTimeCapsuleBed(dataSource);
    entryDiaries = new EntryDiariesService(dataSource, sharedDiaryAccessOn(dataSource));
    members = new DiaryMembersService(dataSource, appSettingsWith());
    invites = new DiaryInvitesService(dataSource, members);
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(`INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`, [
        name,
        `${name}@example.com`,
      ]);
    }
    await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved'), ($2, $1, 'approved')`, [ids.ana, ids.ben]);
    const diaries = dataSource.getRepository(Diary);
    diary.anaMine = (await diaries.save({ userId: ids.ana, name: 'Mine', isDefault: true, position: 0 })).id;
    diary.travel = (await diaries.save({ userId: ids.ana, name: 'Travel secrets', position: 1 })).id;
    diary.vault = (await diaries.save({ userId: ids.ana, name: 'Vault', position: 2 })).id;
    diary.family = (await diaries.save({ userId: ids.ana, name: 'Family', position: 3 })).id;
    diary.benMine = (await diaries.save({ userId: ids.ben, name: 'Mine', isDefault: true, position: 0 })).id;
    diary.benPrivate = (await diaries.save({ userId: ids.ben, name: 'Ben private', position: 1 })).id;
    await diaries.save({ userId: ids.cy, name: 'Mine', isDefault: true, position: 0 });
    realtime = await startRealtimeOnPostgres(database);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  beforeEach(share);

  afterEach(async () => {
    for (const socket of opened.splice(0)) socket.socket.close();
    await query('DELETE FROM entries');
    await query('DELETE FROM diary_members');
    await query('UPDATE diaries SET is_locked = false');
  });

  afterAll(async () => {
    await realtime?.stop();
    await database?.drop();
  });

  it('lets a co-writer read an entry shown in the shared diary, never its home, and never work on it', async () => {
    const trip = await write(ids.ana, 'The coast, privately', diary.travel, { alsoInDiaryIds: [diary.family] });

    const inFamily = await listed(ids.ben, { diaryId: diary.family });
    expect(idsOf(inFamily)).toEqual([trip]);
    expect(inFamily[0]).toMatchObject({ diary_id: diary.family, diary_name: 'Family', linked: true, author: { username: 'ana', you: false } });
    expect(inFamily[0]?.also_in).toBeUndefined();
    expect(JSON.stringify(await listed(ids.ben))).not.toContain('Travel secrets');
    expect(idsOf(await listed(ids.ben))).toEqual([trip]);
    expect((await listed(ids.ben, { search: 'coast' })).map((entry) => [entry.id, entry.search_matches])).toEqual([[trip, ['coast']]]);
    await expect(bed.journal.getBacklinks(ids.ben, trip)).resolves.toMatchObject({ backlinks: [] });
    // Its permalink opens it in the shared diary, read only, without its home
    const permalink = await bed.journal.getEntryByDate(ids.ben, { id: trip });
    expect(permalink.entry).toMatchObject({ diary_id: diary.family, linked: true, author: { username: 'ana' } });
    expect(JSON.stringify(permalink)).not.toContain('Travel secrets');
    expect((await statsFor().getStats(ids.ben, diary.family, DAY)).totalThoughts).toBe(1);

    const edit = { text: 'Changed by ben', tags: [], date: DAY, visibility: 'private' as const };
    await expectApiError(bed.journal.update(ids.ben, trip, edit), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.journal.delete(ids.ben, trip), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.journal.toggleFavorite(ids.ben, trip, true), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.journal.getRevisions(ids.ben, trip), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(entryDiaries.set(ids.ben, trip, []), NotFoundException, 'ENTRY_NOT_FOUND');
    // The owner's own card still names its home and its other diaries
    expect((await listed(ids.ana, { diaryId: diary.family }))[0]).toMatchObject({ diary_name: 'Travel secrets', also_in: [diary.family] });
    // cy is in no diary: nothing of it
    expect(await listed(ids.cy)).toEqual([]);
  });

  it('never shows a locked or sealed entry, or one of a locked home, in a shared diary', async () => {
    const locked = await write(ids.ana, 'Locked thoughts', diary.travel);
    await query('UPDATE entries SET is_locked = true WHERE id = $1', [locked]);
    await expectApiError(entryDiaries.set(ids.ana, locked, [diary.family]), ContentLockedException, 'CONTENT_LOCKED');
    const sealedBy = { seal: { opensOn: `${new Date().getFullYear() + 5}-01-01`, timeZone: 'UTC' } };
    await expectApiError(write(ids.ana, 'For later', diary.travel, { ...sealedBy, alsoInDiaryIds: [diary.family] }), ConflictException, 'ENTRY_DIARIES_LOCKED');
    await query('UPDATE diaries SET is_locked = true WHERE id = $1', [diary.vault]);
    await expectApiError(write(ids.ana, 'In the vault', diary.vault, { alsoInDiaryIds: [diary.family] }), ConflictException, 'ENTRY_DIARIES_LOCKED');

    // Locked after it was shown: ben no longer reads it, nor its words in a search; so too when its home is locked
    const shown = await write(ids.ana, 'Shown, then locked', diary.travel, { alsoInDiaryIds: [diary.family] });
    await query('UPDATE entries SET is_locked = true WHERE id = $1', [shown]);
    expect(await listed(ids.ben, { diaryId: diary.family })).toEqual([]);
    await query('UPDATE entries SET is_locked = false WHERE id = $1', [shown]);
    expect(idsOf(await listed(ids.ben, { diaryId: diary.family }))).toEqual([shown]);
    await query('UPDATE diaries SET is_locked = true WHERE id = $1', [diary.travel]);
    expect(await listed(ids.ben, { diaryId: diary.family })).toEqual([]);
    expect(await listed(ids.ben, { search: 'locked' })).toEqual([]);
    expect((await statsFor().getStats(ids.ben, diary.family, DAY)).totalThoughts).toBe(0);
  });

  it('shows a co-writer’s own entry to the owner only through the shared diary, and drops it when he leaves', async () => {
    const benEntry = await write(ids.ben, 'Ben’s private walk', diary.benPrivate, { alsoInDiaryIds: [diary.family] });

    const forAna = await listed(ids.ana, { diaryId: diary.family });
    expect(forAna).toEqual([expect.objectContaining({ id: benEntry, linked: true, diary_id: diary.family, author: expect.objectContaining({ username: 'ben' }) })]);
    expect(JSON.stringify(forAna)).not.toContain('Ben private');
    expect(await listed(ids.ana, { diaryId: diary.anaMine })).toEqual([]);
    await expectApiError(bed.journal.update(ids.ana, benEntry, { text: 'Mine now', tags: [], date: DAY, visibility: 'private' }), NotFoundException, 'ENTRY_NOT_FOUND');
    // ana cannot show ben's entry anywhere: only its writer chooses
    await expectApiError(entryDiaries.set(ids.ana, benEntry, [diary.anaMine]), NotFoundException, 'ENTRY_NOT_FOUND');

    await members.leave(ids.ben, diary.family);
    expect(await listed(ids.ana, { diaryId: diary.family })).toEqual([]);
    expect(idsOf(await listed(ids.ben, { diaryId: diary.benPrivate }))).toEqual([benEntry]);
    await expect(query('SELECT * FROM entry_diaries WHERE entry_id = $1', [benEntry])).resolves.toEqual([]);
  });

  it('lets the author show a shared diary’s entry in their own diaries, which the others never see, and drops it when the entry passes to the owner', async () => {
    const benShared = await write(ids.ben, 'Lunch with the family', diary.family, { alsoInDiaryIds: [diary.benPrivate] });
    // Another member's entry in the shared diary: only its writer chooses its diaries
    await expectApiError(entryDiaries.set(ids.ana, benShared, [diary.anaMine]), ForbiddenException, 'SHARED_DIARY_AUTHOR_ONLY');
    expect((await listed(ids.ana, { diaryId: diary.family }))[0]?.also_in).toBeUndefined();
    expect((await listed(ids.ben, { diaryId: diary.family }))[0]).toMatchObject({ also_in: [diary.benPrivate] });

    await members.remove(ids.ana, diary.family, ids.ben);
    // Left behind, the entry is ana's now, in Family only
    await expect(query('SELECT user_id, diary_id FROM entries WHERE id = $1', [benShared])).resolves.toEqual([{ user_id: ids.ana, diary_id: diary.family }]);
    await expect(query('SELECT * FROM entry_diaries WHERE entry_id = $1', [benShared])).resolves.toEqual([]);
    expect(await listed(ids.ben, { diaryId: diary.benPrivate })).toEqual([]);
  });

  it('tells the shared diary’s members when an entry is shown there, changed, and taken out', async () => {
    const trip = await write(ids.ana, 'The coast', diary.travel);
    const ben = await realtime.socketOf(ids.ben);
    opened.push(ben);
    const next = async () => JSON.parse(await ben.next()) as unknown;

    await entryDiaries.set(ids.ana, trip, [diary.family]);
    expect(await next()).toEqual({ type: 'diary', diaryId: diary.family });
    await bed.journal.update(ids.ana, trip, { text: 'The coast, again', tags: [], date: DAY, visibility: 'private' });
    expect(await next()).toEqual({ type: 'diary', diaryId: diary.family });
    await entryDiaries.set(ids.ana, trip, []);
    expect(await next()).toEqual({ type: 'diary', diaryId: diary.family });
    // A change to an entry of ana's own diaries alone tells ben nothing
    await bed.journal.update(ids.ana, trip, { text: 'Only mine', tags: [], date: DAY, visibility: 'private' });
    await notifyRealtime(dataSource, activityFor(ids.ben, 0));
    expect(await next()).toEqual({ type: 'activity' });
  });
});
