import { ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeEra, LifeMetric, LifeMetricValue, LifeScale, LifeSubArea, User } from '@/database/entities';
import { LifeErasService } from '@/modules/life-eras/life-eras.service';
import { collectLifeErpForDownload, collectLifeScalesForDownload } from './life-download';
import { LifeAreasService } from './life-areas.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeScalesService } from './life-scales.service';
import { LifeTemplatesService } from './life-templates.service';
import { LifeValuesService } from './life-values.service';
import { LifeCountersService } from './life-counters';
import { LifeLogFeedsService } from './life-log-feeds';
import { WritersCalendarService } from '@/modules/writers-calendar';

describePostgres('PostgreSQL Life ERP scale presets, dates and succession', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let scales: LifeScalesService;
  let eras: LifeErasService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    const calendar = new WritersCalendarService(dataSource);
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    values = new LifeValuesService(dataSource.getRepository(LifeMetricValue), areas, metrics, new LifeCountersService(dataSource.getRepository(LifeMetric), calendar), calendar, new LifeLogFeedsService(dataSource.getRepository(LifeMetric), calendar));
    scales = new LifeScalesService(dataSource.getRepository(LifeScale));
    eras = new LifeErasService(dataSource.getRepository(LifeEra));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    const users = dataSource.getRepository(User);
    writerId = (await users.save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await users.save({ username: 'other', email: 'other@example.com' })).id;
  });

  it('shares a preset’s scale and words with its ratings, changes them together, and leaves them a copy when deleted', async () => {
    const quality = await scales.create(writerId, { name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }] });
    await scales.create(otherId, { name: 'quality', minValue: 1, maxValue: 5, labels: [] });
    await expectApiError(scales.create(writerId, { name: 'QUALITY', minValue: 1, maxValue: 3, labels: [] }), ConflictException, 'LIFE_SCALE_NAME_TAKEN');
    const life = await areas.create(writerId, { name: 'Life' });
    const mood = await metrics.create(writerId, life.id, { name: 'Mood', type: 'rating', frequency: 'month', scaleId: quality.id });
    const sleep = await metrics.create(writerId, life.id, { name: 'Sleep', type: 'rating', frequency: 'year', scaleId: quality.id });
    await values.set(writerId, mood.id, '2026-01', { value: 5 });
    await expectApiError(metrics.create(otherId, (await areas.create(otherId, { name: 'Life' })).id, { name: 'Mood', type: 'rating', frequency: 'month', scaleId: quality.id }), NotFoundException, 'LIFE_SCALE_NOT_FOUND');

    await scales.update(writerId, quality.id, { maxValue: 10, labels: [{ value: 10, label: 'Best' }] });
    const detail = await metrics.describeArea(writerId, life.id);
    expect(detail.metrics.map((metric) => [metric.name, metric.scaleId, metric.maxValue, metric.labels])).toEqual([
      ['Mood', quality.id, 10, [{ value: 10, label: 'Best' }]],
      ['Sleep', quality.id, 10, [{ value: 10, label: 'Best' }]],
    ]);
    await expectApiError(scales.update(writerId, quality.id, { maxValue: 4, labels: [] }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    expect((await scales.list(writerId)).scales).toEqual([expect.objectContaining({ name: 'Quality', metricCount: 2 })]);

    await scales.delete(writerId, quality.id);
    const kept = await metrics.describeArea(writerId, life.id);
    expect(kept.metrics.map((metric) => [metric.scaleId, metric.maxValue, metric.labels])).toEqual([[null, 10, [{ value: 10, label: 'Best' }]], [null, 10, [{ value: 10, label: 'Best' }]]]);
    expect(sleep.id).toBeGreaterThan(mood.id);
  });

  it('dates areas and metrics by hand or from an era, moves them with the era, and keeps its last dates once it goes', async () => {
    const era = await eras.create(writerId, { name: 'Company X', startDate: '2019-03-01', endDate: '2021-08-31' });
    const work = await areas.create(writerId, { name: 'Work', eraId: era.id });
    const commute = await metrics.create(writerId, work.id, { name: 'Commute', type: 'number', frequency: 'month', startsOn: '2020-01-01' });
    const job = await metrics.create(writerId, work.id, { name: 'Job', type: 'rating', frequency: 'month', eraId: era.id });
    expect(work).toMatchObject({ startsOn: '2019-03-01', endsOn: '2021-08-31', eraId: era.id });
    expect(commute).toMatchObject({ startsOn: '2020-01-01', endsOn: null, eraId: null });
    await expectApiError(areas.create(otherId, { name: 'Work', eraId: era.id }), NotFoundException, 'LIFE_ERA_NOT_FOUND');

    await eras.update(writerId, era.id, { endDate: '2022-02-28' });
    expect((await areas.findOwn(writerId, work.id)).endsOn).toBe('2022-02-28');
    expect((await metrics.findOwn(writerId, job.id)).endsOn).toBe('2022-02-28');

    await eras.delete(writerId, era.id);
    expect(await metrics.findOwn(writerId, job.id)).toMatchObject({ startsOn: '2019-03-01', endsOn: '2022-02-28', eraId: null });
    await expect(dataSource.query(`UPDATE life_metrics SET starts_on = '2026-01-02', ends_on = '2026-01-01' WHERE id = $1`, [commute.id]))
      .rejects.toThrow(/chk_life_metrics_dates/);
  });

  it('redefines a metric as its successor under the same name, keeping the old one with its values and one successor only', async () => {
    const life = await areas.create(writerId, { name: 'Life' });
    const happiness = await metrics.create(writerId, life.id, { name: 'Happiness', type: 'rating', frequency: 'month', minValue: 1, maxValue: 10 });
    await values.set(writerId, happiness.id, '2026-01', { value: 8 });

    const { predecessor, successor } = await metrics.succeed(writerId, happiness.id, { name: 'Happiness', type: 'rating', frequency: 'week', startsOn: '2026-03-02' });

    expect(predecessor).toMatchObject({ archived: true, endsOn: '2026-03-01', valueCount: 1, replacedByMetricId: successor.id });
    expect(successor).toMatchObject({ name: 'Happiness', frequency: 'week', maxValue: 5, startsOn: '2026-03-02', replacesMetricId: happiness.id });
    expect((await values.list(writerId, life.id)).values).toEqual([expect.objectContaining({ metricId: happiness.id, period: '2026-01', value: 8 })]);
    await expectApiError(metrics.succeed(writerId, happiness.id, { name: 'Again', type: 'rating', frequency: 'month', startsOn: '2026-06-01' }), ConflictException, 'LIFE_METRIC_ARCHIVED');
    await dataSource.query('UPDATE life_metrics SET archived_at = NULL, name = $2 WHERE id = $1', [happiness.id, 'Happiness before']);
    await expectApiError(metrics.succeed(writerId, happiness.id, { name: 'Again', type: 'rating', frequency: 'month', startsOn: '2026-06-01' }), ConflictException, 'LIFE_METRIC_SUCCEEDED');
    // Back under its first name, it clashes with the tracked successor
    await expectApiError(metrics.update(writerId, happiness.id, { name: 'happiness' }), ConflictException, 'LIFE_METRIC_NAME_TAKEN');

    const download = await collectLifeErpForDownload(dataSource, writerId);
    expect((download[0].metrics as Array<Record<string, unknown>>).map((metric) => [metric.name, metric.replacesMetricId, metric.startsOn, metric.endsOn]))
      .toEqual([['Happiness before', null, null, '2026-03-01'], ['Happiness', happiness.id, '2026-03-02', null]]);
  });

  it('adds a template’s shared scales to the writer’s presets, takes them back with it, and downloads them', async () => {
    const templates = new LifeTemplatesService(dataSource.getRepository(LifeArea));
    const applied = await templates.apply(writerId, { language: 'fr', areas: [{ key: 'life', metrics: ['happiness', 'outlook-general'] }] });

    const listed = await scales.list(writerId);
    expect(listed.scales.map((scale) => [scale.name, scale.metricCount])).toEqual([['Espoir', 1], ['Qualité', 1]]);
    expect(applied.scaleIds).toHaveLength(2);
    const download = await collectLifeScalesForDownload(dataSource, writerId);
    expect(download.map((scale) => scale.name)).toEqual(['Espoir', 'Qualité']);

    await expect(templates.undo(writerId, applied)).resolves.toMatchObject({ removedMetrics: 2, removedScales: 2 });
    expect((await scales.list(writerId)).scales).toEqual([]);
  });
});
