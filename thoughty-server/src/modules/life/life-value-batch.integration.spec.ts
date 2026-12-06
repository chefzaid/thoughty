import type { DataSource } from 'typeorm';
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
import { LifeLogFeedsService } from './life-log-feeds';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeValueBatchService } from './life-value-batch';
import { LifeValuesService } from './life-values.service';

describePostgres('PostgreSQL Life ERP values recorded together (pasted, filled or imported)', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let batch: LifeValueBatchService;
  let logs: LifeLogsService;
  let items: LifeLogItemsService;
  let writerId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    const calendar = new WritersCalendarService(dataSource);
    const counters = new LifeCountersService(dataSource.getRepository(LifeMetric), calendar);
    const feeds = new LifeLogFeedsService(dataSource.getRepository(LifeMetric), calendar);
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    values = new LifeValuesService(dataSource.getRepository(LifeMetricValue), areas, metrics, counters, calendar, feeds);
    batch = new LifeValueBatchService(dataSource.getRepository(LifeMetric), counters, feeds, calendar);
    logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    items = new LifeLogItemsService(dataSource.getRepository(LifeLogItem), logs);
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
  });

  const listed = async (areaId: number) =>
    (await values.list(writerId, areaId)).values.map((value) => [value.metricId, value.period, value.value ?? value.text ?? (value.notApplicable ? 'n/a' : null)]);

  it('records values of several areas and types in one request, reports refusals, and takes the change back', async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    const travels = await areas.create(writerId, { name: 'Travels' });
    const mood = await metrics.create(writerId, health.id, { name: 'Mood', type: 'rating', frequency: 'month' });
    const weight = await metrics.create(writerId, health.id, { name: 'Weight', type: 'number', frequency: 'week', unit: 'kg' });
    const plans = await metrics.create(writerId, travels.id, { name: 'Plans', type: 'text', frequency: 'year' });
    const score = await metrics.create(writerId, health.id, { name: 'Score', type: 'formula', frequency: 'month', formula: `{${mood.id}} * 2` });
    const trips = await logs.create(writerId, travels.id, { name: 'Trips' });
    const count = await metrics.create(writerId, travels.id, { name: 'Trips a year', type: 'log', frequency: 'year', logId: trips.id });
    await items.create(writerId, trips.id, { title: 'Lisbon', occurredOn: '2025-05-10' });
    await values.set(writerId, mood.id, '2026-01', { value: 2 });
    await values.set(writerId, mood.id, '2026-03', { value: 5 });

    const theirs = await dataSource.getRepository(User).save({ username: 'other', email: 'other@example.com' });
    const theirArea = await areas.create(theirs.id, { name: 'Theirs' });
    const theirMetric = await metrics.create(theirs.id, theirArea.id, { name: 'Mood', type: 'rating', frequency: 'month' });

    const answer = await batch.setMany(writerId, {
      cells: [
        { metricId: mood.id, period: '2026-01', value: 4 },
        { metricId: mood.id, period: '2026-02', notApplicable: true },
        { metricId: mood.id, period: '2026-03' },
        { metricId: weight.id, period: '2026-03-01', value: 71.5 },
        { metricId: plans.id, period: '2026', text: 'Japan' },
        { metricId: score.id, period: '2026-01', value: 8 },
        { metricId: count.id, period: '2025', value: 3 },
        { metricId: count.id, period: '2024', value: 2 },
        { metricId: mood.id, period: '2026-04', value: 7 },
        { metricId: theirMetric.id, period: '2026-01', value: 3 },
      ],
    });

    // A week named by its Sunday is the writer's week holding its fourth day, named by its Monday
    expect(answer.saved.map((cell) => [cell.metricId, cell.period, cell.before?.value ?? null, cell.after])).toEqual([
      [mood.id, '2026-01', 2, { value: 4, text: null, notApplicable: false }],
      [mood.id, '2026-02', null, { value: null, text: null, notApplicable: true }],
      [mood.id, '2026-03', 5, null],
      [weight.id, '2026-03-02', null, { value: 71.5, text: null, notApplicable: false }],
      [plans.id, '2026', null, { value: null, text: 'Japan', notApplicable: false }],
      [count.id, '2024', null, { value: 2, text: null, notApplicable: false }],
    ]);
    expect(answer.refused.map((cell) => [cell.metricId, cell.code])).toEqual([
      [score.id, 'LIFE_FORMULA_CALCULATED'],
      [count.id, 'LIFE_LOG_FED'],
      [mood.id, 'LIFE_VALUE_OUT_OF_RANGE'],
      [theirMetric.id, 'LIFE_METRIC_NOT_FOUND'],
    ]);
    expect(await listed(health.id)).toEqual([[mood.id, '2026-01', 4], [mood.id, '2026-02', 'n/a'], [weight.id, '2026-03-02', 71.5]]);
    expect(await listed(travels.id)).toEqual([[plans.id, '2026', 'Japan'], [count.id, '2024', 2], [count.id, '2025', 1]]);

    // Sending back what each held before takes the change back, the periods without data before left without
    const undo = await batch.setMany(writerId, {
      cells: answer.saved.map((cell) => ({ metricId: cell.metricId, period: cell.period, ...(cell.before ?? {}) })),
    });
    expect(undo.refused).toEqual([]);
    expect(await listed(health.id)).toEqual([[mood.id, '2026-01', 2], [mood.id, '2026-03', 5]]);
    expect(await listed(travels.id)).toEqual([[count.id, '2025', 1]]);
    expect(await dataSource.query('SELECT COUNT(*)::int AS count FROM life_metric_values WHERE metric_id = $1', [theirMetric.id])).toEqual([{ count: 0 }]);
  });
});
