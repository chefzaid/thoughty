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
import { LifeArea, LifeCheckInReflection, LifeEntryLink, LifeLog, LifeLogField, LifeLogItem, LifeMetric, LifeMetricValue, LifeSubArea, Person, User } from '@/database/entities';
import { PeopleService } from '@/modules/people/people.service';
import { LifeAreasService } from './life-areas.service';
import { LifeCheckInReflectionsService } from './life-check-in-reflections.service';
import { LifeCountersService } from './life-counters';
import { LifeLogFeedsService } from './life-log-feeds';
import { collectLifeCheckInReflectionsForDownload, collectLifeErpForDownload } from './life-download';
import { LifeEntryLinksService } from './life-entry-links.service';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeValuesService } from './life-values.service';
import { WritersCalendarService } from '@/modules/writers-calendar';

describePostgres('PostgreSQL Life ERP counters, item links and reflections', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let logs: LifeLogsService;
  let items: LifeLogItemsService;
  let links: LifeEntryLinksService;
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
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    const users = dataSource.getRepository(User);
    writerId = (await users.save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await users.save({ username: 'other', email: 'other@example.com' })).id;
  });

  const one = async (sql: string, parameters: unknown[]) => ((await dataSource.query(sql, parameters)) as { id: number }[])[0].id;
  const entry = (userId: number, date: string, tags: string[] = [], extra = '') =>
    one(`INSERT INTO entries (user_id, date, content, tags${extra ? `, ${extra}` : ''}) VALUES ($1, $2, 'Text', $3${extra ? ', TRUE' : ''}) RETURNING id`, [userId, date, tags]);
  const person = (userId: number, name: string, groups: string[] = []) =>
    one('INSERT INTO people (user_id, name, groups) VALUES ($1, $2, $3) RETURNING id', [userId, name, groups]);
  const mention = (entryId: number, personId: number) => dataSource.query('INSERT INTO entry_people (entry_id, person_id) VALUES ($1, $2)', [entryId, personId]);
  const countsOf = async (areaId: number, metricId: number) =>
    (await values.list(writerId, areaId)).values.filter((value) => value.metricId === metricId).map((value) => [value.period, value.value, value.counted]);

  it('counts the entries of a tag, a person or a group in every period the writer wrote in, and takes counts by hand in the others', async () => {
    const marie = await person(writerId, 'Marie');
    const tom = await person(writerId, 'Tom', ['family']);
    const theirs = await person(otherId, 'Zoe');
    const area = await areas.create(writerId, { name: 'Socials' });
    await expectApiError(metrics.create(writerId, area.id, { name: 'Seen', type: 'counter', frequency: 'month', counterPersonIds: [theirs] }), NotFoundException, 'PERSON_NOT_FOUND');
    await expectApiError(metrics.create(writerId, area.id, { name: 'Seen', type: 'counter', frequency: 'month' }), BadRequestException, 'LIFE_COUNTER_SOURCE_REQUIRED');
    const counter = await metrics.create(writerId, area.id, {
      name: 'Friend events', type: 'counter', frequency: 'month', counterTags: ['friends'], counterPersonIds: [marie], counterGroups: ['Family'],
    });
    expect(counter).toMatchObject({ type: 'counter', minValue: 0, checkIn: false, counterTags: ['friends'], counterPersonIds: [marie], counterGroups: ['Family'] });

    const both = await entry(writerId, '2026-03-02', ['friends']);
    await mention(both, marie);
    await mention(await entry(writerId, '2026-03-20'), tom);
    await entry(writerId, '2026-03-21', ['work']);
    await entry(writerId, '2026-04-03', ['work']);
    await entry(writerId, '2026-05-03', ['friends'], 'is_locked');
    const binned = await entry(writerId, '2026-06-01', ['friends']);
    await dataSource.query('UPDATE entries SET deleted_at = now() WHERE id = $1', [binned]);
    await entry(otherId, '2026-03-05', ['friends']);

    // March: one entry with both a tag and Marie, one with Tom of the family; April: written in, none matching
    expect(await countsOf(area.id, counter.id)).toEqual([['2026-03', 2, true], ['2026-04', 0, true]]);
    const unlocked = await runWithContentAccess({ ...LOCKED_ACCESS, unlockedUserId: writerId }, () => values.list(writerId, area.id));
    expect(unlocked.values.filter((value) => value.counted).map((value) => value.period)).toEqual(['2026-03', '2026-04', '2026-05']);

    // A period with entries counts itself; one without takes a count by hand, until it has entries
    await expectApiError(values.set(writerId, counter.id, '2026-03', { value: 5 }), ConflictException, 'LIFE_COUNTER_COUNTED');
    await values.set(writerId, counter.id, '2019-02', { value: 4 });
    await values.set(writerId, counter.id, '2026-07', { value: 1 });
    expect(await countsOf(area.id, counter.id)).toEqual([['2019-02', 4, false], ['2026-03', 2, true], ['2026-04', 0, true], ['2026-07', 1, false]]);
    await entry(writerId, '2026-07-04', ['friends']);
    expect(await countsOf(area.id, counter.id)).toContainEqual(['2026-07', 1, true]);

    // A weekly counter counts by the week's Monday
    const weekly = await metrics.create(writerId, area.id, { name: 'Friends weekly', type: 'counter', frequency: 'week', counterTags: ['friends'] });
    expect((await countsOf(area.id, weekly.id))[0]).toEqual(['2026-03-02', 1, true]);

    const [download] = await collectLifeErpForDownload(dataSource, writerId);
    const downloaded = (download.metrics as Array<Record<string, unknown>>).find((metric) => metric.id === counter.id);
    expect(downloaded).toMatchObject({ counterTags: ['friends'], counterPersonIds: [marie], counterGroups: ['Family'] });
    expect(downloaded?.values).toHaveLength(2);
  });

  it('averages the journal’s moods in every period with one, takes values by hand in the others, and never asks in the check-in', async () => {
    const area = await areas.create(writerId, { name: 'Life' });
    await expectApiError(metrics.create(writerId, area.id, { name: 'Mood', type: 'mood', frequency: 'month', minValue: 0 }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    const mood = await metrics.create(writerId, area.id, { name: 'Mood', type: 'mood', frequency: 'month' });
    expect(mood).toMatchObject({ type: 'mood', minValue: 1, maxValue: 5, checkIn: false });
    const moody = (date: string, value: number, userId = writerId) => dataSource.query("INSERT INTO entries (user_id, date, content, mood) VALUES ($1, $2, 'Text', $3)", [userId, date, value]);
    await moody('2026-03-02', 4);
    await moody('2026-03-20', 5);
    await moody('2026-03-25', 2);
    await entry(writerId, '2026-04-03');
    await moody('2026-05-01', 3, otherId);

    // March: the average of three moods; April: written in without a mood, so not worked out
    expect(await countsOf(area.id, mood.id)).toEqual([['2026-03', 3.67, true]]);
    await expectApiError(values.set(writerId, mood.id, '2026-03', { value: 1 }), ConflictException, 'LIFE_MOOD_RECORDED');
    await values.set(writerId, mood.id, '2026-04', { value: 2 });
    await expectApiError(values.set(writerId, mood.id, '2026-05', { value: 6 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    expect(await countsOf(area.id, mood.id)).toEqual([['2026-03', 3.67, true], ['2026-04', 2, false]]);
    const daily = await metrics.create(writerId, area.id, { name: 'Daily mood', type: 'mood', frequency: 'day' });
    expect((await countsOf(area.id, daily.id)).map(([period, value]) => [period, value])).toEqual([['2026-03-02', 4], ['2026-03-20', 5], ['2026-03-25', 2]]);
  });

  it('keeps a rating’s step, and takes only the values on its scale', async () => {
    const area = await areas.create(writerId, { name: 'Health' });
    const sleep = await metrics.create(writerId, area.id, { name: 'Sleep quality', type: 'rating', frequency: 'month', minValue: 1, maxValue: 10, step: 0.5 });
    expect(sleep).toMatchObject({ minValue: 1, maxValue: 10, step: 0.5 });
    await values.set(writerId, sleep.id, '2026-03', { value: 7.5 });
    await expectApiError(values.set(writerId, sleep.id, '2026-04', { value: 7.25 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    expect(await countsOf(area.id, sleep.id)).toEqual([['2026-03', 7.5, false]]);
    // Whole steps no longer hold 7.5; a 0.25 step still does
    await expectApiError(metrics.update(writerId, sleep.id, { step: 1 }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    await expect(metrics.update(writerId, sleep.id, { step: 0.25 })).resolves.toMatchObject({ step: 0.25 });
  });

  it('follows a merge of people and stops counting a person deleted', async () => {
    const people = new PeopleService(dataSource.getRepository(Person));
    const marie = await person(writerId, 'Marie');
    const duplicate = await person(writerId, 'Marie B');
    const area = await areas.create(writerId, { name: 'Socials' });
    const counter = await metrics.create(writerId, area.id, { name: 'Marie', type: 'counter', frequency: 'year', counterPersonIds: [duplicate, marie] });

    await people.merge(writerId, marie, { duplicateId: duplicate });
    expect((await metrics.findOwn(writerId, counter.id)).counterPersonIds).toEqual([marie]);
    await people.delete(writerId, marie);
    expect((await metrics.findOwn(writerId, counter.id)).counterPersonIds).toEqual([]);
    // Still a counter with nothing to count: it keeps working, renamed without new sources
    await expect(metrics.update(writerId, counter.id, { name: 'Marie (gone)' })).resolves.toMatchObject({ name: 'Marie (gone)', counterPersonIds: [] });
  });

  it('links entries to the writer’s log items, lists them beside the notes, and takes them away', async () => {
    const area = await areas.create(writerId, { name: 'Travels' });
    const trips = await logs.create(writerId, area.id, { name: 'Trips' });
    const lisbon = await items.create(writerId, trips.id, { title: 'Lisbon', occurredOn: '2026-03-02' });
    const written = await entry(writerId, '2026-03-04');
    const theirs = await entry(otherId, '2026-03-04');

    const linked = await links.linkItem(writerId, lisbon.id, written);
    expect(linked).toMatchObject({ entryId: written, metricId: null, period: null, logItemId: lisbon.id, logItemTitle: 'Lisbon', logId: trips.id, logName: 'Trips', areaName: 'Travels' });
    expect((await links.linkItem(writerId, lisbon.id, written)).id).toBe(linked.id);
    expect((await links.list(writerId)).links).toEqual([linked]);
    await expectApiError(links.linkItem(writerId, lisbon.id, theirs), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(links.linkItem(otherId, lisbon.id, theirs), NotFoundException, 'LIFE_LOG_ITEM_NOT_FOUND');

    const [download] = await collectLifeErpForDownload(dataSource, writerId);
    const [log] = download.logs as Array<{ items: Array<{ notes: unknown[] }> }>;
    expect(log.items[0].notes).toEqual([expect.objectContaining({ entryId: written })]);

    await logs.update(writerId, trips.id, { archived: true });
    await expectApiError(links.linkItem(writerId, lisbon.id, await entry(writerId, '2026-03-05')), ConflictException, 'LIFE_LOG_ARCHIVED');
    await expectApiError(links.unlink(otherId, linked.id), NotFoundException, 'LIFE_ENTRY_LINK_NOT_FOUND');
    await expect(links.unlink(writerId, linked.id)).resolves.toEqual({ success: true });
    expect((await links.list(writerId)).links).toEqual([]);
  });

  it('keeps the writer’s entries as the reflections of a day’s check-in', async () => {
    const written = await entry(writerId, '2026-12-06');
    const reflection = await reflections.create(writerId, { day: '2026-12-06', entryId: written });
    expect(reflection).toMatchObject({ day: '2026-12-06', entryId: written, entryDate: '2026-12-06' });
    expect(await reflections.ofDay(writerId, '2026-12-06')).toEqual([reflection]);
    expect(await reflections.ofDay(otherId, '2026-12-06')).toEqual([]);
    expect(await collectLifeCheckInReflectionsForDownload(dataSource, writerId)).toEqual([expect.objectContaining({ day: '2026-12-06', entryId: written })]);
    await expectApiError(reflections.delete(otherId, reflection.id), NotFoundException, 'LIFE_REFLECTION_NOT_FOUND');
    await reflections.delete(writerId, reflection.id);
    expect(await reflections.ofDay(writerId, '2026-12-06')).toEqual([]);
  });
});
