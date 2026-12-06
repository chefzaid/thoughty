import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import JSZip from 'jszip';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { BookVersion, Diary, Entry, Setting, User } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { BookEntrySourceService } from '@/modules/books/book-entry-source.service';
import { bookVersionHoldsOthersEntries } from '@/modules/books/book-version-locks';
import { BookVersionsService } from '@/modules/books/book-versions.service';
import { BooksService } from '@/modules/books/books.service';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { EntrySearchService } from '@/modules/entries/entry-search.service';
import { IoService } from '@/modules/io/io.service';
import { MarkdownArchiveService } from '@/modules/io/markdown-archive.service';
import { StatsCorrelationService } from '@/modules/stats/stats-correlation.service';
import { StatsGoalService } from '@/modules/stats/stats-goal.service';
import { StatsMoodService } from '@/modules/stats/stats-mood.service';
import { StatsRecordsService } from '@/modules/stats/stats-records.service';
import { StatsTopWordsService } from '@/modules/stats/stats-top-words.service';
import { StatsWritersService } from '@/modules/stats/stats-writers.service';
import { StatsWritingTimesService } from '@/modules/stats/stats-writing-times.service';
import { StatsService } from '@/modules/stats/stats.service';
import { timeCapsuleServiceOn } from '@/modules/time-capsules/time-capsules.test-helpers';
import { DiaryInvitesService } from './diary-invites.service';
import { DiaryMembersService } from './diary-members.service';
import { sharedDiaryAccessOn } from './shared-diaries.test-helpers';
import { importDiaryLinksOn } from '@/modules/io/import-diary-links.test-helpers';
import { WritersCalendarService } from '@/modules/writers-calendar';

const DAY = '2026-11-20';

/**
 * Books, exports and stats of a whole shared diary on PostgreSQL (ADR 0026, slice 4). ana owns Family, shared with ben
 * and dee; dee blocked ben; ben locked one entry and sealed another, and wrote one with a place. ana's book and export
 * of Family hold every entry she may reach, each naming its writer, without ben's place; a co-writer's hold their own
 * entries; cloud sync and every other book or export hold the writer's own. Stats of Family count it whole for each
 * member as far as they reach, the AI and goals left to the writer's own entries.
 */
describePostgres('PostgreSQL books, exports and stats of a shared diary', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let books: BooksService;
  let source: BookEntrySourceService;
  let io: IoService;
  let archive: MarkdownArchiveService;
  let stats: StatsService;
  const ids = { ana: 0, ben: 0, dee: 0 };
  let family = 0;
  const written: Record<string, number> = {};

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const write = async (name: string, userId: number, diaryId: number, extra = '') => {
    const [{ id }] = await query(
      `INSERT INTO entries (user_id, diary_id, date, index, content, tags, visibility, mood)
       VALUES ($1, $2, $3, (SELECT COUNT(*) + 1 FROM entries WHERE user_id = $1 AND date = $3), $4, '{kite}', 'private', 4)
       RETURNING id`,
      [userId, diaryId, DAY, `${name} words about the kite ${extra}`.trim()],
    );
    written[name] = Number(id);
  };
  const config = { getConfig: async () => ({ language: 'en' }) };
  const contentsOf = (text: string) => Object.keys(written).filter((name) => text.includes(`${name} words`)).sort();

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    const members = new DiaryMembersService(dataSource, appSettingsWith());
    const invites = new DiaryInvitesService(dataSource, members);
    const defaults: Record<string, number> = {};
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      );
      defaults[name] = (await dataSource.getRepository(Diary).save({ userId: ids[name], name: 'Mine', isDefault: true, position: 0 })).id;
      if (name !== 'ana') {
        await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved'), ($2, $1, 'approved')`, [
          ids.ana,
          ids[name],
        ]);
      }
    }
    family = (await dataSource.getRepository(Diary).save({ userId: ids.ana, name: 'Family', position: 1, goalType: 'entries_per_week', goalTarget: 3 })).id;
    for (const coWriter of [ids.ben, ids.dee]) {
      await members.invite(ids.ana, family, coWriter);
      await invites.accept(coWriter, family);
    }

    await write('ana', ids.ana, family);
    await write('ben', ids.ben, family);
    await query(`UPDATE entries SET location_name = 'Ben home' WHERE id = $1`, [written.ben]);
    await write('benLocked', ids.ben, family);
    await query('UPDATE entries SET is_locked = true WHERE id = $1', [written.benLocked]);
    await write('benSealed', ids.ben, family);
    await query(`UPDATE entries SET sealed_until = now() + interval '5 years' WHERE id = $1`, [written.benSealed]);
    await write('dee', ids.dee, family);
    await write('anaHome', ids.ana, defaults.ana!);
    await write('benHome', ids.ben, defaults.ben!);
    await query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [ids.dee, ids.ben]);

    const entries = dataSource.getRepository(Entry);
    const shared = sharedDiaryAccessOn(dataSource);
    const noAi = { isConfigured: jest.fn().mockResolvedValue(true), composeBookChapter: jest.fn(), composeChapterFraming: jest.fn() };
    source = new BookEntrySourceService(entries, {} as never, new EntrySearchService(entries), shared);
    books = new BooksService(source, dataSource.getRepository(User), noAi as never, {} as never, { findAll: async () => [] } as never, config as never, featureFlagsWith());
    io = new IoService(
      entries, dataSource.getRepository(Setting), dataSource.getRepository(Diary), dataSource.getRepository(User),
      new EntryMentionsService(entries), timeCapsuleServiceOn(dataSource), { getFileBuffer: jest.fn() } as never, config as never,
      featureFlagsWith(), shared, importDiaryLinksOn(dataSource, shared),
    );
    archive = new MarkdownArchiveService(entries, dataSource.getRepository(Diary), { getFileBuffer: jest.fn() } as never, config as never, timeCapsuleServiceOn(dataSource), shared);
    stats = new StatsService(
      entries,
      { analyze: jest.fn().mockResolvedValue(null) } as never,
      new StatsCorrelationService(entries),
      new StatsMoodService(entries),
      new StatsGoalService(dataSource.getRepository(Diary), entries, new WritersCalendarService(dataSource)),
      new StatsWritingTimesService(entries),
      new StatsRecordsService(entries),
      new StatsTopWordsService(entries),
      new StatsWritersService(entries),
      shared,
    );
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  const bookOf = async (userId: number, extra: Record<string, unknown> = {}) =>
    String((await books.export(userId, { narrative: false, format: 'md', chapterMode: 'single', includeLocation: true, ...extra })).content);

  it('makes the owner’s book of the diary whole, naming each writer, and nothing of another member’s lock, seal or place', async () => {
    const book = await bookOf(ids.ana, { diaryId: family });

    expect(contentsOf(book)).toEqual(['ana', 'ben', 'dee']);
    expect(book).toContain('*Written by ben*');
    expect(book).toContain('*Written by dee*');
    expect(book).not.toContain('Ben home');
    await expectApiError(books.export(ids.ana, { diaryId: family, format: 'md' }), BadRequestException, 'BOOK_AI_SHARED_ENTRIES');

    // Her book of all her diaries, and a co-writer's book of Family, hold their own entries only
    expect(contentsOf(await bookOf(ids.ana))).toEqual(['ana', 'anaHome']);
    expect(contentsOf(await bookOf(ids.ben, { diaryId: family }))).toEqual(['ben']);
    expect(await bookOf(ids.ben, { diaryId: family })).toContain('Ben home');
    expect(contentsOf(await bookOf(ids.dee, { diaryId: family }))).toEqual(['dee']);
    await expectApiError(bookOf(ids.ben, { diaryId: (await query(`SELECT id FROM diaries WHERE user_id = $1`, [ids.dee]))[0].id }), NotFoundException, 'DIARY_NOT_FOUND');
  });

  it('lets the owner pick other members’ entries of the diary for a book, and a co-writer only their own', async () => {
    const picked = await bookOf(ids.ana, { source: 'entries', entryIds: `${written.ben},${written.dee}` });
    expect(contentsOf(picked)).toEqual(['ben', 'dee']);
    for (const name of ['benLocked', 'benSealed']) {
      await expectApiError(source.select(ids.ana, { source: 'entries', entryIds: String(written[name]) }), BadRequestException, 'BOOK_PICKED_ENTRIES_UNAVAILABLE');
    }
    await expectApiError(source.select(ids.ben, { source: 'entries', entryIds: String(written.ana) }), BadRequestException, 'BOOK_PICKED_ENTRIES_UNAVAILABLE');
    expect((await source.describePickedEntries(ids.ben, `${written.ana},${written.ben}`)).missingIds).toEqual([written.ana]);
  });

  it('keeps a saved book holding other members’ entries from a share link', async () => {
    const versions = new BookVersionsService(dataSource.getRepository(BookVersion), books);
    const version = await versions.create(ids.ana, { diaryId: family, narrative: false, format: 'md' });
    const own = await versions.create(ids.ana, { narrative: false, format: 'md' });
    const manifestOf = async (id: number) => (await dataSource.getRepository(BookVersion).findOneByOrFail({ id })).manifest;

    await expect(bookVersionHoldsOthersEntries(dataSource.manager, ids.ana, await manifestOf(version.id))).resolves.toBe(true);
    await expect(bookVersionHoldsOthersEntries(dataSource.manager, ids.ana, await manifestOf(own.id))).resolves.toBe(false);
  });

  it('exports the diary whole for its owner, each entry naming its writer, and the writer’s own entries otherwise', async () => {
    const whole = JSON.parse(String((await io.export(ids.ana, family, false, 'json', DAY, true, true)).content)) as {
      entries: Array<{ content: string; author?: string; location?: unknown }>;
    };
    expect(whole.entries.map((entry) => [entry.content.split(' ')[0], entry.author, Boolean(entry.location)])).toEqual([
      ['ana', 'ana', false],
      ['ben', 'ben', false],
      ['dee', 'dee', false],
    ]);

    // Cloud sync's export, a co-writer's export of the diary and an export of all diaries: the writer's own entries
    expect(contentsOf(String((await io.export(ids.ana, family, false, 'json', DAY)).content))).toEqual(['ana']);
    expect(contentsOf(String((await io.export(ids.ben, family, false, 'json', DAY, false, true)).content))).toEqual(['ben', 'benSealed']);
    const all = String((await io.export(ids.ben, undefined, false, 'json', DAY, false, true)).content);
    expect(contentsOf(all)).toEqual(['ben', 'benHome', 'benSealed']);
    expect(all).toContain('"diary": "Family"');
    expect(all).not.toContain('"author"');
  });

  it('archives the diary whole for its owner, and a co-writer’s own entries of it for them', async () => {
    const zipOf = async (userId: number) => {
      const chunks: Buffer[] = [];
      await (await archive.prepare(userId, family, DAY)).write(async (chunk) => {
        chunks.push(chunk);
      });
      const zip = await JSZip.loadAsync(Buffer.concat(chunks));
      const files = await Promise.all(Object.values(zip.files).filter((file) => file.name.endsWith('.md')).map((file) => file.async('string')));
      return files.join('\n');
    };

    const owners = await zipOf(ids.ana);
    expect(contentsOf(owners)).toEqual(['ana', 'ben', 'dee']);
    expect(owners).toContain('author: "dee"');
    expect(contentsOf(await zipOf(ids.dee))).toEqual(['dee']);
  });

  it('counts the diary whole in each member’s stats as far as they reach, with each writer’s share', async () => {
    const anas = await stats.getStats(ids.ana, family, DAY);
    expect(anas.totalThoughts).toBe(3);
    expect(anas.writers?.map((writer) => [writer.username, writer.entries, writer.you])).toEqual([
      ['ana', 1, true],
      ['ben', 1, false],
      ['dee', 1, false],
    ]);
    expect(anas.moods.recordedEntries).toBe(3);
    // Her goal of the diary counts her own entries
    expect(anas.goals).toEqual([expect.objectContaining({ diaryId: family, progress: 1 })]);

    // ben and dee blocked each other: neither counts the other's entries; ben counts his own sealed one, his locked one only once unlocked
    const bens = await stats.getStats(ids.ben, family, DAY);
    expect(bens.writers?.map((writer) => writer.username)).toEqual(['ben', 'ana']);
    expect(bens.writers?.[0]).toEqual(expect.objectContaining({ entries: 2, you: true }));
    expect(bens.goals).toEqual([]);
    const dees = await stats.getStats(ids.dee, family, DAY);
    expect(dees.totalThoughts).toBe(2);

    // Stats of all their diaries count their own entries only
    await expect(stats.getStats(ids.ana, undefined, DAY)).resolves.toEqual(expect.objectContaining({ totalThoughts: 2 }));
    await expect(stats.getStats(ids.ana, undefined, DAY)).resolves.not.toHaveProperty('writers');
  });
});
