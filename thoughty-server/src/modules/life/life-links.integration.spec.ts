import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { LOCKED_ACCESS, runWithContentAccess } from '@/common/content-lock';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeCheckInReflection, LifeEntryLink, LifeLog, LifeLogField, LifeLogItem, LifeMetric, LifeMetricValue, LifeSubArea, User } from '@/database/entities';
import { LIFE_ENTRY_LINK_LIMIT } from './dto';
import { LifeAreaEntriesService } from './life-area-entries.service';
import { LifeAreasService } from './life-areas.service';
import { LifeCheckInReflectionsService } from './life-check-in-reflections.service';
import { LifeCheckInService } from './life-check-in.service';
import { collectLifeErpForDownload } from './life-download';
import { LifeEntryLinksService } from './life-entry-links.service';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeValuesService } from './life-values.service';
import { LifeCountersService } from './life-counters';
import { LifeLogFeedsService } from './life-log-feeds';
import { WritersCalendarService } from '@/modules/writers-calendar';

describePostgres('PostgreSQL Life ERP links and check-ins', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let links: LifeEntryLinksService;
  let areaEntries: LifeAreaEntriesService;
  let checkIn: LifeCheckInService;
  let logs: LifeLogsService;
  let items: LifeLogItemsService;
  let reflections: LifeCheckInReflectionsService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    const calendar = new WritersCalendarService(dataSource);
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    values = new LifeValuesService(dataSource.getRepository(LifeMetricValue), areas, metrics, new LifeCountersService(dataSource.getRepository(LifeMetric), calendar), calendar, new LifeLogFeedsService(dataSource.getRepository(LifeMetric), calendar));
    logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    items = new LifeLogItemsService(dataSource.getRepository(LifeLogItem), logs);
    links = new LifeEntryLinksService(dataSource.getRepository(LifeEntryLink), areas, metrics, items, logs, calendar);
    reflections = new LifeCheckInReflectionsService(dataSource.getRepository(LifeCheckInReflection));
    areaEntries = new LifeAreaEntriesService(dataSource.getRepository(LifeArea), areas);
    checkIn = new LifeCheckInService(dataSource.getRepository(LifeMetric), areas, metrics, values, links, reflections, calendar);
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    const users = dataSource.getRepository(User);
    writerId = (await users.save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await users.save({ username: 'other', email: 'other@example.com' })).id;
  });

  const one = async (sql: string, parameters: unknown[]) => ((await dataSource.query(sql, parameters)) as { id: number }[])[0].id;
  const diary = (userId: number, name: string) => one('INSERT INTO diaries (user_id, name) VALUES ($1, $2) RETURNING id', [userId, name]);
  const entry = (userId: number, diaryId: number, date: string, options: { tags?: string[]; title?: string; extra?: string } = {}) =>
    one(
      `INSERT INTO entries (user_id, diary_id, date, content, tags, title${options.extra ? `, ${options.extra}` : ''})
       VALUES ($1, $2, $3, $4, $5, $6${options.extra ? ', TRUE' : ''}) RETURNING id`,
      [userId, diaryId, date, `Written on ${date}`, options.tags ?? [], options.title ?? null],
    );

  it('links an area to the writer’s own diary and tags, and shows their entries, the latest first', async () => {
    const health = await diary(writerId, 'Health notes');
    const elsewhere = await diary(writerId, 'Journal');
    const others = await diary(otherId, 'Theirs');
    await expectApiError(areas.create(writerId, { name: 'Health', diaryId: others }), NotFoundException, 'DIARY_NOT_FOUND');
    const area = await areas.create(writerId, { name: 'Health', diaryId: health, tags: ['sport'] });
    expect([area.diaryId, area.tags]).toEqual([health, ['sport']]);

    const inDiary = await entry(writerId, health, '2026-03-01', { title: 'Check-up' });
    const tagged = await entry(writerId, elsewhere, '2026-03-04', { tags: ['sport', 'run'] });
    await entry(writerId, elsewhere, '2026-03-05', { tags: ['work'] });
    await entry(writerId, health, '2026-03-06', { extra: 'is_locked' });
    await entry(otherId, others, '2026-03-07', { tags: ['sport'] });
    const binned = await entry(writerId, health, '2026-03-08');
    await dataSource.query('UPDATE entries SET deleted_at = now() WHERE id = $1', [binned]);

    const listed = await areaEntries.list(writerId, area.id);
    expect(listed.entries.map((item) => [item.id, item.date, item.title])).toEqual([[tagged, '2026-03-04', null], [inDiary, '2026-03-01', 'Check-up']]);
    expect(listed.entries[0]).toMatchObject({ excerpt: 'Written on 2026-03-04', tags: ['sport', 'run'], diaryId: elsewhere });
    expect((await areaEntries.list(writerId, area.id, 1)).hasMore).toBe(true);
    // Unlocked, the locked entry shows too
    const unlocked = await runWithContentAccess({ ...LOCKED_ACCESS, unlockedUserId: writerId }, () => areaEntries.list(writerId, area.id));
    expect(unlocked.entries).toHaveLength(3);

    const cleared = await areas.update(writerId, area.id, { diaryId: null, tags: [] });
    expect([cleared.diaryId, cleared.tags]).toEqual([null, []]);
    expect(await areaEntries.list(writerId, area.id)).toEqual({ entries: [], hasMore: false });
    await expectApiError(areaEntries.list(otherId, area.id), NotFoundException, 'LIFE_AREA_NOT_FOUND');
  });

  it('links the writer’s entries to a period of a metric, once, within the limits, and takes the link away', async () => {
    const journal = await diary(writerId, 'Journal');
    const area = await areas.create(writerId, { name: 'Life' });
    const happiness = await metrics.create(writerId, area.id, { name: 'Happiness', type: 'rating', frequency: 'month' });
    const note = await entry(writerId, journal, '2026-03-04', { title: 'A good month' });
    const capsule = await entry(writerId, journal, '2026-03-05', { title: 'Sealed' });
    await dataSource.query(`UPDATE entries SET sealed_until = now() + interval '1 year' WHERE id = $1`, [capsule]);

    const linked = await links.link(writerId, happiness.id, { period: '2026-03', entryId: note });
    expect(linked).toMatchObject({ entryId: note, entryDate: '2026-03-04', entryTitle: 'A good month', metricName: 'Happiness', frequency: 'month', period: '2026-03', areaId: area.id, areaName: 'Life' });
    expect((await links.link(writerId, happiness.id, { period: '2026-03', entryId: note })).id).toBe(linked.id);
    expect((await links.link(writerId, happiness.id, { period: '2026-03', entryId: capsule })).entryTitle).toBeNull();

    await expectApiError(links.link(writerId, happiness.id, { period: '2026-03-04', entryId: note }), BadRequestException, 'LIFE_PERIOD_INVALID');
    const theirs = await entry(otherId, await diary(otherId, 'Theirs'), '2026-03-04');
    await expectApiError(links.link(writerId, happiness.id, { period: '2026-03', entryId: theirs }), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(links.link(otherId, happiness.id, { period: '2026-03', entryId: theirs }), NotFoundException, 'LIFE_METRIC_NOT_FOUND');

    // One entry is about at most LIFE_ENTRY_LINK_LIMIT periods
    for (let month = 4; month < 3 + LIFE_ENTRY_LINK_LIMIT; month++) {
      await links.link(writerId, happiness.id, { period: `${2026 + Math.floor((month - 1) / 12)}-${String(((month - 1) % 12) + 1).padStart(2, '0')}`, entryId: note });
    }
    await expectApiError(links.link(writerId, happiness.id, { period: '2030-01', entryId: note }), BadRequestException, 'LIFE_ENTRY_LINK_LIMIT_REACHED');

    // The recycle bin hides a link until the entry is restored; the list is the writer's alone
    await dataSource.query('UPDATE entries SET deleted_at = now() WHERE id = $1', [capsule]);
    expect((await links.list(writerId)).links.map((link) => link.entryId)).not.toContain(capsule);
    expect((await links.list(otherId)).links).toEqual([]);

    await expectApiError(links.unlink(otherId, linked.id), NotFoundException, 'LIFE_ENTRY_LINK_NOT_FOUND');
    expect(await links.unlink(writerId, linked.id)).toEqual({ success: true });
    await expectApiError(links.unlink(writerId, linked.id), NotFoundException, 'LIFE_ENTRY_LINK_NOT_FOUND');

    await metrics.update(writerId, happiness.id, { archived: true });
    await expectApiError(links.link(writerId, happiness.id, { period: '2026-03', entryId: note }), ConflictException, 'LIFE_METRIC_ARCHIVED');

    const [downloaded] = await collectLifeErpForDownload(dataSource, writerId);
    const [metric] = downloaded.metrics as Array<{ checkIn: boolean; notes: Array<{ periodStart: string; entryId: number }> }>;
    expect(metric.checkIn).toBe(true);
    // The download keeps the link of an entry in the recycle bin, as it keeps the entry
    expect(metric.notes.slice(0, 2)).toMatchObject([{ periodStart: '2026-03-01', entryId: capsule }, { periodStart: '2026-04-01', entryId: note }]);
    expect(downloaded).toMatchObject({ diaryId: null, tags: [] });
  });

  it('describes the check-in and counts what is due on the last day of each period, within the dates', async () => {
    const life = await areas.create(writerId, { name: 'Life' });
    const health = await areas.create(writerId, { name: 'Health' });
    const filed = await areas.create(writerId, { name: 'Old job' });
    await metrics.create(writerId, filed.id, { name: 'Stress', type: 'rating', frequency: 'day' });
    await areas.update(writerId, filed.id, { archived: true });
    const happiness = await metrics.create(writerId, life.id, { name: 'Happiness', type: 'rating', frequency: 'month' });
    const sleep = await metrics.create(writerId, health.id, { name: 'Sleep', type: 'duration', frequency: 'day' });
    const weight = await metrics.create(writerId, health.id, { name: 'Weight', type: 'number', frequency: 'week' });
    await metrics.create(writerId, health.id, { name: 'Notes', type: 'text', frequency: 'day', checkIn: false });
    await metrics.create(writerId, health.id, { name: 'Smoking', type: 'boolean', frequency: 'year', endsOn: '2021-12-31' });
    await values.set(writerId, happiness.id, '2025-12', { value: 4 });
    await values.set(writerId, happiness.id, '2024-12', { value: 3 });
    const journal = await diary(writerId, 'Journal');
    await links.link(writerId, happiness.id, { period: '2025-12', entryId: await entry(writerId, journal, '2025-12-30') });

    const described = await checkIn.describe(writerId, '2026-12-31');
    expect(described.areas.map((area) => area.name)).toEqual(['Life', 'Health']);
    expect(described.metrics.map((metric) => metric.name)).toEqual(['Happiness', 'Sleep', 'Weight', 'Smoking']);
    expect(described.values).toEqual([{ metricId: happiness.id, period: '2025-12', value: 4, text: null, notApplicable: false, counted: false }]);
    expect(described.links.map((link) => link.period)).toEqual(['2025-12']);

    // 31 December 2026 is a Thursday: the day, the month and the year end; Smoking ended with 2021
    expect(await checkIn.dueCount(writerId, '2026-12-31')).toBe(2);
    await values.set(writerId, sleep.id, '2026-12-31', { value: 7.5 });
    await values.set(writerId, happiness.id, '2026-12', { notApplicable: true });
    expect(await checkIn.dueCount(writerId, '2026-12-31')).toBe(0);
    // Sunday 3 January 2027 ends a week: Sleep and Weight
    expect(await checkIn.dueCount(writerId, '2027-01-03')).toBe(2);
    await values.set(writerId, weight.id, '2026-12-28', { value: 70 });
    expect(await checkIn.dueCount(writerId, '2027-01-03')).toBe(1);
    expect(await checkIn.dueCount(otherId, '2027-01-03')).toBe(0);
  });
});
