import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeLog, LifeLogField, LifeLogItem, LifeMetric, LifeMetricValue, LifeSubArea, User } from '@/database/entities';
import { WritersCalendarService } from '@/modules/writers-calendar';
import { LifeAreasService } from './life-areas.service';
import { LifeCountersService } from './life-counters';
import { collectLifeErpForDownload } from './life-download';
import { LifeLogFeedsService } from './life-log-feeds';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeTemplatesService } from './life-templates.service';
import { LifeValuesService } from './life-values.service';

describePostgres('PostgreSQL Life ERP roll-ups, log metrics and formulas across areas', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let logs: LifeLogsService;
  let items: LifeLogItemsService;
  let templates: LifeTemplatesService;
  let writerId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    const calendar = new WritersCalendarService(dataSource);
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    values = new LifeValuesService(
      dataSource.getRepository(LifeMetricValue), areas, metrics, new LifeCountersService(dataSource.getRepository(LifeMetric), calendar), calendar,
      new LifeLogFeedsService(dataSource.getRepository(LifeMetric), calendar),
    );
    logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    items = new LifeLogItemsService(dataSource.getRepository(LifeLogItem), logs);
    templates = new LifeTemplatesService(dataSource.getRepository(LifeArea));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
  });

  it('feeds a metric of another area from a log, counted or summed, and keeps the log while it does', async () => {
    const travels = await areas.create(writerId, { name: 'Travels' });
    const finances = await areas.create(writerId, { name: 'Finances' });
    const trips = await logs.create(writerId, travels.id, { name: 'Trips', fields: [{ name: 'Expenses', type: 'money', unit: '€' }, { name: 'Country', type: 'text' }] });
    const [expenses, country] = trips.fields;
    await items.create(writerId, trips.id, { title: 'Lisbon', occurredOn: '2025-05-10', values: [{ fieldId: expenses.id, value: 800.25 }] });
    await items.create(writerId, trips.id, { title: 'Rome', status: 'in_progress', occurredOn: '2025-11-02', values: [{ fieldId: expenses.id, value: 1200 }] });
    await items.create(writerId, trips.id, { title: 'Kyoto', status: 'planned', occurredOn: '2026-04-01', values: [{ fieldId: expenses.id, value: 3000 }] });
    await items.create(writerId, trips.id, { title: 'Oslo', occurredOn: '2026-02-01' });

    const spent = await metrics.create(writerId, finances.id, { name: 'Travels', type: 'log', frequency: 'year', unit: '€', logId: trips.id, logFieldId: expenses.id });
    expect(spent).toMatchObject({ type: 'log', logId: trips.id, logFieldId: expenses.id, checkIn: false, rollup: null });
    const count = await metrics.create(writerId, travels.id, { name: 'Trips a month', type: 'log', frequency: 'month', logId: trips.id });
    await values.set(writerId, spent.id, '2019', { value: 950 });
    await expectApiError(values.set(writerId, spent.id, '2025', { value: 1 }), ConflictException, 'LIFE_LOG_FED');
    // Oslo has no expenses: 2026 is not fed, and takes a value typed by hand
    await expect(values.set(writerId, spent.id, '2026', { value: 10.5 })).resolves.toMatchObject({ value: 10.5 });

    const { values: listed } = await values.list(writerId, finances.id);
    expect(listed.map((value) => [value.period, value.value, value.counted])).toEqual([['2019', 950, false], ['2025', 2000.25, true], ['2026', 10.5, false]]);
    const { values: counted } = await values.list(writerId, travels.id);
    expect(counted.map((value) => [value.metricId, value.period, value.value])).toEqual([[count.id, '2025-05', 1], [count.id, '2025-11', 1], [count.id, '2026-02', 1]]);

    // What it reads is checked, and stays while it reads it
    await expectApiError(metrics.create(writerId, finances.id, { name: 'Odd', type: 'log', frequency: 'year' }), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(metrics.create(writerId, finances.id, { name: 'Odd', type: 'log', frequency: 'year', logId: trips.id, logFieldId: country.id }), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(metrics.create(writerId, finances.id, { name: 'Odd', type: 'log', frequency: 'year', logId: trips.id + 99 }), NotFoundException, 'LIFE_LOG_NOT_FOUND');
    await expectApiError(metrics.create(writerId, finances.id, { name: 'Odd', type: 'number', frequency: 'year', logId: trips.id }), BadRequestException, 'LIFE_LOG_FEED_INVALID');
    await expectApiError(logs.deleteField(writerId, expenses.id), ConflictException, 'LIFE_LOG_FEEDS_METRIC');
    await expectApiError(logs.updateField(writerId, expenses.id, { type: 'text' }), ConflictException, 'LIFE_LOG_FIELD_HAS_VALUES');
    await expectApiError(logs.delete(writerId, trips.id), ConflictException, 'LIFE_LOG_FEEDS_METRIC');
    await expectApiError(areas.delete(writerId, travels.id), ConflictException, 'LIFE_LOG_FEEDS_METRIC');

    const [download] = (await collectLifeErpForDownload(dataSource, writerId)).filter((area) => area.name === 'Finances');
    expect((download.metrics as Record<string, unknown>[])[0]).toMatchObject({ type: 'log', logId: trips.id, logFieldId: expenses.id, rollup: null });

    // Counting instead of summing, then a number again, lets the log go
    await expect(metrics.update(writerId, spent.id, { logFieldId: null })).resolves.toMatchObject({ logFieldId: null });
    await expect(logs.deleteField(writerId, expenses.id)).resolves.toEqual({ success: true });
    await metrics.delete(writerId, count.id);
    await expect(metrics.update(writerId, spent.id, { type: 'number' })).rejects.toThrow();
    await metrics.delete(writerId, spent.id);
    await expect(areas.delete(writerId, travels.id)).resolves.toEqual({ success: true });
  });

  it('rolls up daily and weekly metrics, read bare by formulas of any area, never closing a loop across areas', async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    const life = await areas.create(writerId, { name: 'Life' });
    const steps = await metrics.create(writerId, health.id, { name: 'Steps', type: 'number', frequency: 'day', rollup: 'sum' });
    expect(steps.rollup).toBe('sum');
    await expectApiError(metrics.create(writerId, health.id, { name: 'Mood', type: 'rating', frequency: 'month', rollup: 'average' }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    await expectApiError(metrics.create(writerId, health.id, { name: 'Diet', type: 'text', frequency: 'day', rollup: 'count' }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    await values.set(writerId, steps.id, '2026-03-02', { value: 8000 });

    const walked = await metrics.create(writerId, life.id, { name: 'Walked', type: 'formula', frequency: 'month', formula: `{${steps.id}} / 1000` });
    const happiness = await metrics.create(writerId, life.id, { name: 'Happiness', type: 'rating', frequency: 'month' });
    const score = await metrics.create(writerId, health.id, { name: 'Score', type: 'formula', frequency: 'month', formula: `{${walked.id}} + {${happiness.id}}` });
    await expectApiError(metrics.update(writerId, walked.id, { formula: `{${score.id}} * 2` }), BadRequestException, 'LIFE_FORMULA_LOOP');

    // Life's page gets the values of what its formulas read in Health; Health's those of Life's metrics Score reads
    const lifeValues = await values.list(writerId, life.id);
    expect(lifeValues.values).toEqual([expect.objectContaining({ metricId: steps.id, period: '2026-03-02', value: 8000 })]);
    await values.set(writerId, happiness.id, '2026-03', { value: 4 });
    const healthValues = await values.list(writerId, health.id);
    expect(healthValues.values.map((value) => value.metricId)).toEqual([steps.id, happiness.id]);

    // The roll-up a formula reads bare stays, as does the metric and the area
    await expectApiError(metrics.update(writerId, steps.id, { rollup: null }), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    await expect(metrics.update(writerId, steps.id, { rollup: 'average' })).resolves.toMatchObject({ rollup: 'average' });
    await expectApiError(areas.delete(writerId, health.id), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    // A metric that stops being daily lets its roll-up go
    const sleep = await metrics.create(writerId, health.id, { name: 'Sleep', type: 'duration', frequency: 'week', rollup: 'average' });
    await expect(metrics.update(writerId, sleep.id, { frequency: 'month' })).resolves.toMatchObject({ rollup: null });

    const all = await metrics.listAll(writerId);
    expect(all.map((metric) => metric.name)).toEqual(['Steps', 'Score', 'Sleep', 'Walked', 'Happiness']);
    await expect(logs.listAll(writerId)).resolves.toEqual([]);
  });

  it('feeds a template’s yearly expenses from the logs of the areas chosen with it, a number without them', async () => {
    const result = await templates.apply(writerId, {
      language: 'en',
      areas: [{ key: 'finances', metrics: ['travel-spending', 'goods'] }, { key: 'travels', metrics: [], logs: ['trips'] }],
    });
    const listed = await metrics.listAll(writerId);
    const [trips] = await logs.listAll(writerId);
    expect(listed.map((metric) => [metric.name, metric.type, metric.logId, metric.logFieldId])).toEqual([
      ['Travels', 'log', trips.id, trips.fields.find((field) => field.name === 'Expenses')!.id],
      ['Goods', 'number', null, null],
    ]);
    // Taking it back takes the metric before the log it reads
    await expect(templates.undo(writerId, result)).resolves.toMatchObject({ removedMetrics: 2, removedLogs: 1, removedAreas: 2 });
  });
});
