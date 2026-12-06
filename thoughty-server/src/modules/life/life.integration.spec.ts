import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeMetric, LifeMetricValue, LifeSubArea, User } from '@/database/entities';
import { LIFE_AREA_LIMIT } from './dto';
import { collectLifeErpForDownload } from './life-download';
import { LifeAreasService } from './life-areas.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeValuesService } from './life-values.service';
import { LifeCountersService } from './life-counters';
import { LifeLogFeedsService } from './life-log-feeds';
import { WritersCalendarService } from '@/modules/writers-calendar';

describePostgres('PostgreSQL Life ERP', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    const calendar = new WritersCalendarService(dataSource);
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    values = new LifeValuesService(dataSource.getRepository(LifeMetricValue), areas, metrics, new LifeCountersService(dataSource.getRepository(LifeMetric), calendar), calendar, new LifeLogFeedsService(dataSource.getRepository(LifeMetric), calendar));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    const users = dataSource.getRepository(User);
    writerId = (await users.save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await users.save({ username: 'other', email: 'other@example.com' })).id;
  });

  it('keeps each writer’s areas apart, in their order, one name each whatever its case, up to the limit', async () => {
    const health = await areas.create(writerId, { name: 'Health', icon: '🏃', color: '#2A9D8F' });
    const work = await areas.create(writerId, { name: 'Work' });
    await areas.create(otherId, { name: 'Health' });
    await expectApiError(areas.create(writerId, { name: 'HEALTH' }), ConflictException, 'LIFE_AREA_NAME_TAKEN');
    await expectApiError(areas.update(writerId, work.id, { name: 'health' }), ConflictException, 'LIFE_AREA_NAME_TAKEN');
    await expectApiError(areas.update(otherId, work.id, { name: 'Mine' }), NotFoundException, 'LIFE_AREA_NOT_FOUND');

    await areas.reorder(writerId, [work.id, health.id]);
    const { areas: listed } = await areas.list(writerId);
    expect(listed.map((area) => [area.name, area.position])).toEqual([['Work', 0], ['Health', 1]]);
    await expectApiError(areas.reorder(writerId, [work.id]), BadRequestException, 'LIFE_ORDER_INVALID');

    await Promise.all(Array.from({ length: LIFE_AREA_LIMIT + 2 }, (_, index) => areas.create(otherId, { name: `Area ${index}` }).catch(() => null)));
    expect((await areas.list(otherId)).areas).toHaveLength(LIFE_AREA_LIMIT);
  });

  it('records monthly ratings and yearly numbers, zero and not applicable apart from no data', async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    const sleep = await areas.createSubArea(writerId, health.id, { name: 'Sleep' });
    const mood = await metrics.create(writerId, health.id, {
      name: 'Mood', type: 'rating', frequency: 'month', labels: [{ value: 5, label: 'Excellent' }, { value: 1, label: 'Abysmal' }],
    });
    const hours = await metrics.create(writerId, health.id, { name: 'Hours slept', type: 'number', frequency: 'year', unit: 'h', minValue: 0, subAreaId: sleep.id });

    await values.set(writerId, mood.id, '2026-01', { value: 4 });
    await values.set(writerId, mood.id, '2026-02', { notApplicable: true });
    await values.set(writerId, hours.id, '2025', { value: 0 });
    await values.set(writerId, hours.id, '2026', { value: 7.25 });
    await values.set(writerId, mood.id, '2026-01', { value: 5 });
    await expectApiError(values.set(writerId, mood.id, '2026-03', { value: 6 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    await expectApiError(values.set(writerId, hours.id, '2026-03', { value: 6 }), BadRequestException, 'LIFE_PERIOD_INVALID');
    await expectApiError(values.set(otherId, mood.id, '2026-03', { value: 3 }), NotFoundException, 'LIFE_METRIC_NOT_FOUND');

    expect((await values.list(writerId, health.id)).values).toEqual([
      { metricId: mood.id, period: '2026-01', value: 5, text: null, notApplicable: false, counted: false },
      { metricId: mood.id, period: '2026-02', value: null, text: null, notApplicable: true, counted: false },
      { metricId: hours.id, period: '2025', value: 0, text: null, notApplicable: false, counted: false },
      { metricId: hours.id, period: '2026', value: 7.25, text: null, notApplicable: false, counted: false },
    ]);

    await values.clear(writerId, mood.id, '2026-02');
    const detail = await metrics.describeArea(writerId, health.id);
    expect(detail.metrics.map((metric) => [metric.name, metric.valueCount, metric.subAreaId])).toEqual([['Mood', 1, null], ['Hours slept', 2, sleep.id]]);
    expect(detail.metrics[0].labels).toEqual([{ value: 1, label: 'Abysmal' }, { value: 5, label: 'Excellent' }]);
    expect(detail.area.metricCount).toBe(2);
  });

  it('records every type by day, week, quarter and year, a choice and a text in their own columns', async () => {
    const workout = await areas.create(writerId, { name: 'Workout' });
    const create = (name: string, type: 'duration' | 'boolean' | 'choice' | 'frequency' | 'trend' | 'text', frequency: 'day' | 'week' | 'quarter' | 'year', extra = {}) =>
      metrics.create(writerId, workout.id, { name, type, frequency, ...extra });
    const sleep = await create('Sleep', 'duration', 'day', { maxValue: 24 });
    const gym = await create('Gym', 'boolean', 'day');
    const program = await create('Program', 'choice', 'week', { labels: [{ value: 1, label: 'Push' }, { value: 2, label: 'Pull' }] });
    const often = await create('Rest days', 'frequency', 'quarter');
    const strength = await create('Strength', 'trend', 'year');
    const notes = await create('Notes', 'text', 'week');
    expect([sleep, gym, often, strength].map((metric) => [metric.unit, metric.minValue, metric.maxValue]))
      .toEqual([['hours', null, 24], [null, 0, 1], [null, 0, 4], [null, -2, 2]]);

    await values.set(writerId, sleep.id, '2026-03-05', { value: 7.5 });
    await values.set(writerId, gym.id, '2026-03-05', { value: 1 });
    await values.set(writerId, program.id, '2026-03-02', { value: 2 });
    await values.set(writerId, often.id, '2026-Q2', { value: 4 });
    await values.set(writerId, strength.id, '2026', { value: -2 });
    await values.set(writerId, notes.id, '2026-03-02', { text: 'Deload week' });
    await expectApiError(values.set(writerId, program.id, '2026-03-03', { value: 1 }), BadRequestException, 'LIFE_PERIOD_INVALID');
    await expectApiError(values.set(writerId, program.id, '2026-03-09', { value: 3 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    await expectApiError(values.set(writerId, gym.id, '2026-03-06', { value: 2 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    await expectApiError(values.set(writerId, notes.id, '2026-03-09', { value: 2 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');

    expect((await values.list(writerId, workout.id)).values.map((value) => [value.period, value.value, value.text])).toEqual([
      ['2026-03-05', 7.5, null], ['2026-03-05', 1, null], ['2026-03-02', 2, null], ['2026-Q2', 4, null], ['2026', -2, null], ['2026-03-02', null, 'Deload week'],
    ]);
    const [stored] = await dataSource.query(`SELECT number_value, choice_value FROM life_metric_values WHERE metric_id = $1`, [program.id]);
    expect(stored).toEqual({ number_value: null, choice_value: 2 });

    await expectApiError(metrics.update(writerId, program.id, { labels: [{ value: 1, label: 'Push' }, { value: 3, label: 'Legs' }] }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    await expect(metrics.update(writerId, program.id, { labels: [{ value: 2, label: 'Pull day' }, { value: 3, label: 'Legs' }] }))
      .resolves.toMatchObject({ labels: [{ value: 2, label: 'Pull day' }, { value: 3, label: 'Legs' }] });
    await expectApiError(metrics.update(writerId, sleep.id, { unit: 'minutes' }), ConflictException, 'LIFE_METRIC_HAS_VALUES');
  });

  it('keeps how recorded values read: type and frequency stay while values exist, and the range holds them', async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    const mood = await metrics.create(writerId, health.id, { name: 'Mood', type: 'rating', frequency: 'month', minValue: 1, maxValue: 10 });
    await values.set(writerId, mood.id, '2026-01', { value: 8 });

    await expectApiError(metrics.update(writerId, mood.id, { type: 'number' }), ConflictException, 'LIFE_METRIC_HAS_VALUES');
    await expectApiError(metrics.update(writerId, mood.id, { frequency: 'year' }), ConflictException, 'LIFE_METRIC_HAS_VALUES');
    await expectApiError(metrics.update(writerId, mood.id, { maxValue: 5 }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    await expect(metrics.update(writerId, mood.id, { minValue: 0, name: 'Happiness', direction: 'lower' }))
      .resolves.toMatchObject({ minValue: 0, maxValue: 10, name: 'Happiness', direction: 'lower', valueCount: 1 });

    await metrics.update(writerId, mood.id, { archived: true });
    await expectApiError(values.set(writerId, mood.id, '2026-02', { value: 3 }), ConflictException, 'LIFE_METRIC_ARCHIVED');
    expect((await values.list(writerId, health.id)).values).toHaveLength(1);
    expect((await areas.list(writerId)).areas[0].metricCount).toBe(0);
  });

  it('leaves a deleted sub-area’s metrics in the area, and deletes an area with everything in it', async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    const work = await areas.create(writerId, { name: 'Work' });
    const sleep = await areas.createSubArea(writerId, health.id, { name: 'Sleep' });
    await expectApiError(areas.createSubArea(writerId, health.id, { name: 'sleep' }), ConflictException, 'LIFE_SUB_AREA_NAME_TAKEN');
    await expectApiError(
      metrics.create(writerId, work.id, { name: 'Focus', type: 'rating', frequency: 'month', subAreaId: sleep.id }),
      NotFoundException,
      'LIFE_SUB_AREA_NOT_FOUND',
    );
    const rest = await metrics.create(writerId, health.id, { name: 'Rest', type: 'rating', frequency: 'month', subAreaId: sleep.id });
    await values.set(writerId, rest.id, '2026-05', { value: 3 });

    await areas.deleteSubArea(writerId, sleep.id);
    expect((await metrics.describeArea(writerId, health.id)).metrics[0]).toMatchObject({ id: rest.id, subAreaId: null, valueCount: 1 });

    await areas.delete(writerId, health.id);
    const [{ count }] = await dataSource.query('SELECT COUNT(*)::int AS count FROM life_metric_values');
    expect(count).toBe(0);
    await expectApiError(metrics.describeArea(writerId, health.id), NotFoundException, 'LIFE_AREA_NOT_FOUND');
  });

  it('reorders an area’s metrics, and downloads every area with its metrics and values', async () => {
    const health = await areas.create(writerId, { name: 'Health', description: 'Body' });
    const mood = await metrics.create(writerId, health.id, { name: 'Mood', type: 'rating', frequency: 'month' });
    const weight = await metrics.create(writerId, health.id, { name: 'Weight', type: 'number', frequency: 'year', unit: 'kg' });
    await metrics.reorder(writerId, health.id, [weight.id, mood.id]);
    await values.set(writerId, mood.id, '2026-02', { value: 0 + 2 });
    await values.set(writerId, weight.id, '2026', { notApplicable: true });
    await areas.create(otherId, { name: 'Theirs' });

    const download = await collectLifeErpForDownload(dataSource, writerId);

    expect(download).toEqual([
      expect.objectContaining({
        name: 'Health',
        description: 'Body',
        subAreas: [],
        metrics: [
          expect.objectContaining({ name: 'Weight', unit: 'kg', position: 0, values: [expect.objectContaining({ periodStart: '2026-01-01', value: null, notApplicable: true })] }),
          expect.objectContaining({ name: 'Mood', minValue: 1, maxValue: 5, position: 1, values: [expect.objectContaining({ periodStart: '2026-02-01', value: 2, notApplicable: false })] }),
        ],
      }),
    ]);
  });
});
