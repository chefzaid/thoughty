import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import type { DataSource } from 'typeorm';
import { Diary, Entry } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { buildTimeCapsuleBed } from '@/modules/time-capsules/time-capsules.integration.test-helpers';
import { DiaryInvitesService } from './diary-invites.service';
import { DiaryMembersService } from './diary-members.service';

const DAY = '2025-11-20';
const TODAY = '2026-11-20';
/** Random picks are drawn this many times, so a withheld entry would come up among them. */
const DRAWS = 25;
const DRAWS_TIMEOUT_MS = 30_000;

/**
 * The reading views of shared diaries on PostgreSQL (ADR 0026, slice 3): Highlights (the random entry and On this day),
 * comfort reads, the reader, random entry, open tasks and the tag manager hold the other members' entries of the
 * diaries shared with the reader, each saying who wrote it, and never another member's sealed or locked entry, a
 * blocked writer's, or an entry of a diary the reader left. ana owns Family, shared with ben and dee; dee blocked ben;
 * eve wrote in Trip, ana's, then left it.
 */
describePostgres('PostgreSQL reading views across shared diaries', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let bed: ReturnType<typeof buildTimeCapsuleBed>;
  const ids = { ana: 0, ben: 0, dee: 0, eve: 0 };
  const diaries = { family: 0, trip: 0 };
  const written: Record<string, number> = {};

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const write = async (name: string, userId: number, diaryId: number, text: string, tags: string[], extra: Record<string, unknown> = {}) => {
    written[name] = (await bed.journal.create(userId, { text, tags, date: DAY, diaryId, format: 'markdown', ...extra })).entryId;
  };
  const nameOf = (id: number) => Object.keys(written).find((name) => written[name] === id);
  const namesOf = (entries: Array<{ id: number }>) => entries.map((entry) => nameOf(entry.id)).sort();
  const tagsOf = async (name: string) => (await dataSource.getRepository(Entry).findOneByOrFail({ id: written[name]! })).tags;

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

    await write('ana', ids.ana, diaries.family, 'Ana flew the kite\n- [ ] Ana buys string', ['kite', 'gratitude']);
    await write('ben', ids.ben, diaries.family, 'Ben mended the kite\n- [ ] Ben glues the frame', ['kite', 'gratitude', 'repair']);
    await write('benLocked', ids.ben, diaries.family, 'Ben locked kite thoughts\n- [ ] Ben secret task', ['gratitude', 'secret']);
    await query('UPDATE entries SET is_locked = true WHERE id = $1', [written.benLocked]);
    await write('benSealed', ids.ben, diaries.family, 'Ben sealed kite letter\n- [ ] Ben sealed task', ['gratitude', 'capsule'], {
      seal: { opensOn: `${new Date().getFullYear() + 5}-01-01`, timeZone: 'UTC' },
    });
    await write('dee', ids.dee, diaries.family, 'Dee told a kite story\n- [ ] Dee tells it again', ['kite', 'gratitude']);
    await write('benOwn', ids.ben, 0, 'Ben kite at home\n- [ ] Ben home task', ['kite', 'gratitude']);
    await write('eve', ids.eve, diaries.trip, 'Eve packed the kite\n- [ ] Eve packs', ['kite', 'gratitude', 'packing']);
    // dee blocks ben: they stay in ana's diary, and no longer reach each other's entries there
    await query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [ids.dee, ids.ben]);
    // eve leaves Trip: what she wrote there stays, as ana's, saying who wrote it
    await members.leave(ids.eve, diaries.trip);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  /** What every reader may reach of the entries above, by name. */
  const reachable = {
    ana: ['ana', 'ben', 'dee', 'eve'],
    ben: ['ana', 'ben', 'benOwn'],
    dee: ['ana', 'dee'],
    eve: [] as string[],
  };

  it('shows On this day across the shared diaries with each writer, and nothing withheld', async () => {
    const onThisDayOf = async (userId: number, diaryId?: number) =>
      Object.values((await bed.journal.getHighlights(userId, { today: TODAY, diaryId })).onThisDay).flat();

    for (const reader of Object.keys(reachable) as (keyof typeof reachable)[]) {
      expect(namesOf(await onThisDayOf(ids[reader]))).toEqual(reachable[reader]);
    }
    const forAna = await onThisDayOf(ids.ana);
    expect(forAna.find((entry) => entry.id === written.ben)?.author).toMatchObject({ username: 'ben', you: false });
    expect(forAna.find((entry) => entry.id === written.ana)?.author).toMatchObject({ username: 'ana', you: true });
    // Trip has no co-writer left: eve's entry, now ana's, still says who wrote it
    expect(forAna.find((entry) => entry.id === written.eve)?.author).toMatchObject({ username: 'eve', formerMember: true });
    // One diary's highlights hold that diary only
    expect(namesOf(await onThisDayOf(ids.ben, diaries.family))).toEqual(['ana', 'ben']);
  });

  it('draws the Highlights random entry and the journal’s random entry among the reachable ones only', async () => {
    for (const reader of ['ben', 'dee', 'ana'] as const) {
      const drawn = new Set<string>();
      for (let draw = 0; draw < DRAWS; draw += 1) {
        const { randomEntry } = await bed.journal.getHighlights(ids[reader], { today: TODAY });
        drawn.add(nameOf(randomEntry!.id)!);
        drawn.add(nameOf((await bed.journal.getRandomEntry(ids[reader], {})).id)!);
      }
      expect([...drawn].every((name) => reachable[reader].includes(name))).toBe(true);
    }
    const { randomEntry } = await bed.journal.getHighlights(ids.dee, { today: TODAY, diaryId: diaries.family });
    expect(['ana', 'dee']).toContain(nameOf(randomEntry!.id));
    await expect(bed.journal.getRandomEntry(ids.eve, {})).rejects.toMatchObject({ status: 404 });
    expect((await bed.journal.getHighlights(ids.eve, { today: TODAY })).randomEntry).toBeNull();
    // 150 draws, each a few queries: Jest's 5 seconds run out while the other suites share the database
  }, DRAWS_TIMEOUT_MS);

  it('offers comfort reads from the shared diaries with their writers, nothing withheld', async () => {
    const picksOf = async (userId: number) => (await bed.journal.getComfortReads(userId, {})).entries;

    expect(namesOf(await picksOf(ids.dee))).toEqual(['ana', 'dee']);
    expect(namesOf(await picksOf(ids.ben))).toEqual(['ana', 'ben', 'benOwn']);
    expect(await picksOf(ids.eve)).toEqual([]);
    for (let draw = 0; draw < DRAWS; draw += 1) {
      const picks = await picksOf(ids.ana);
      expect(picks.every((pick) => reachable.ana.includes(nameOf(pick.id)!))).toBe(true);
      const ben = picks.find((pick) => pick.id === written.ben);
      if (ben) expect(ben.author).toMatchObject({ username: 'ben', you: false });
    }
    const [deeOwn] = (await picksOf(ids.dee)).filter((pick) => pick.id === written.dee);
    expect(deeOwn?.author).toMatchObject({ username: 'dee', you: true });
  });

  it('reads a shared diary like a book with every member’s entry and its writer, and none withheld', async () => {
    const first = await bed.journal.readEntry(ids.ana, { diaryId: diaries.family });
    expect(first.total).toBe(3);
    const read = await bed.journal.readEntry(ids.ana, { diaryId: diaries.family, entryId: written.ben });
    expect(read.entry).toMatchObject({ id: written.ben, author: { username: 'ben', you: false } });
    expect((await bed.journal.readEntry(ids.dee, {})).total).toBe(2);
    expect((await bed.journal.readEntry(ids.ben, {})).total).toBe(3);

    for (const [reader, name] of [
      ['ana', 'benLocked'],
      ['ana', 'benSealed'],
      ['dee', 'ben'],
      ['ben', 'dee'],
      ['eve', 'eve'],
    ] as const) {
      await expect(bed.journal.readEntry(ids[reader], { entryId: written[name] })).rejects.toMatchObject({ status: 404 });
    }
    // The comfort reads open in the reader by their IDs, another member's among them
    const offered = await bed.journal.readEntry(ids.dee, { ids: `${written.ana},${written.dee}`, entryId: written.ana });
    expect(offered).toMatchObject({ total: 2, entry: { author: { username: 'ana' } } });
  });

  it('lists the open tasks of the shared diaries with their writers, and lets any member tick them', async () => {
    const tasksOf = async (userId: number) => (await bed.journal.getOpenTasks(userId, { limit: 50 })).tasks;
    const namesOfTasks = async (userId: number) => [...new Set((await tasksOf(userId)).map((task) => nameOf(task.entryId)))].sort();

    for (const reader of Object.keys(reachable) as (keyof typeof reachable)[]) {
      expect(await namesOfTasks(ids[reader])).toEqual(reachable[reader]);
    }
    const anaTask = (await tasksOf(ids.dee)).find((task) => task.entryId === written.ana)!;
    expect(anaTask.author).toMatchObject({ username: 'ana', you: false });
    expect((await tasksOf(ids.ben)).find((task) => task.entryId === written.benOwn)).not.toHaveProperty('author');

    // dee ticks ana's task; ben's stays out of her reach
    await bed.journal.setTask(ids.dee, written.ana!, { line: anaTask.line, checked: true, text: anaTask.text });
    expect(await namesOfTasks(ids.ana)).toEqual(['ben', 'dee', 'eve']);
    await expect(bed.journal.setTask(ids.dee, written.ben!, { line: 1, checked: true })).rejects.toMatchObject({ status: 404 });
  });

  it('counts the shared diaries’ tags apart, and renames and deletes a tag on the writer’s own entries only', async () => {
    const usageOf = async (userId: number) =>
      Object.fromEntries((await bed.journal.getTagUsage(userId)).tags.map(({ tag, count, sharedCount }) => [tag, [count, sharedCount]]));

    expect(await usageOf(ids.dee)).toEqual({ gratitude: [1, 1], kite: [1, 1] });
    expect(await usageOf(ids.ana)).toEqual({ gratitude: [2, 2], kite: [2, 2], packing: [1, 0], repair: [0, 1] });
    expect(await usageOf(ids.eve)).toEqual({});

    await expect(bed.journal.renameTag(ids.ana, 'kite', 'flight')).resolves.toEqual({ success: true, affectedCount: 2 });
    expect(await tagsOf('ana')).toEqual(['flight', 'gratitude']);
    expect(await tagsOf('eve')).toEqual(['flight', 'gratitude', 'packing']);
    for (const name of ['ben', 'dee', 'benOwn']) {
      expect(await tagsOf(name)).toContain('kite');
    }
    // A tag only the other members use is theirs to rename
    await expect(bed.journal.renameTag(ids.ana, 'repair', 'fix')).rejects.toMatchObject({ status: 404 });

    await expect(bed.journal.deleteTag(ids.dee, 'gratitude')).resolves.toEqual({ success: true, affectedCount: 1 });
    expect(await tagsOf('dee')).toEqual(['kite']);
    expect(await tagsOf('ana')).toContain('gratitude');
    expect(await tagsOf('benLocked')).toContain('gratitude');
  });
});
