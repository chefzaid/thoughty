import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeGoal, LifeLog, LifeLogField, LifeMetric, LifeScale, LifeSubArea, User } from '@/database/entities';
import { LifeAreasService } from './life-areas.service';
import { collectLifeErpForDownload, collectLifeGoalsForDownload } from './life-download';
import { LifeGoalsService } from './life-goals.service';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeScalesService } from './life-scales.service';
import { LifeTemplatesService } from './life-templates.service';

describePostgres('PostgreSQL Life ERP goals, targets, habits and the typical week', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let logs: LifeLogsService;
  let goals: LifeGoalsService;
  let scales: LifeScalesService;
  let templates: LifeTemplatesService;
  let writerId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    goals = new LifeGoalsService(dataSource.getRepository(LifeGoal), metrics, logs);
    scales = new LifeScalesService(dataSource.getRepository(LifeScale));
    templates = new LifeTemplatesService(dataSource.getRepository(LifeArea));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
  });

  it('keeps a metric’s target, habit and planned days, and refuses a preset narrowed under a target', async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    const quality = await scales.create(writerId, { name: 'Quality', minValue: 1, maxValue: 5, labels: [] });
    const happiness = await metrics.create(writerId, health.id, { name: 'Happiness', type: 'rating', frequency: 'month', scaleId: quality.id, target: 4 });
    const stretched = await metrics.create(writerId, health.id, { name: 'Stretched', type: 'boolean', frequency: 'day', habit: true, plannedDays: [3, 1] });
    const lifting = await metrics.create(writerId, health.id, { name: 'Lifting days', type: 'number', frequency: 'month', minValue: 0, maxValue: 31, plannedDays: [1, 3, 5] });

    expect([happiness.target, stretched.habit, stretched.plannedDays, lifting.plannedDays]).toEqual([4, true, [1, 3], [1, 3, 5]]);
    await expectApiError(scales.update(writerId, quality.id, { maxValue: 3 }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    await expectApiError(metrics.update(writerId, stretched.id, { frequency: 'month', habit: true }), BadRequestException, 'LIFE_METRIC_HABIT_INVALID');
    // A daily habit made monthly lets the habit and its days go
    await expect(metrics.update(writerId, stretched.id, { frequency: 'month' })).resolves.toMatchObject({ habit: false, plannedDays: [] });

    const [download] = await collectLifeErpForDownload(dataSource, writerId);
    const downloaded = (download.metrics as Record<string, unknown>[]).map((metric) => [metric.name, Number(metric.target ?? 0), metric.habit, metric.plannedDays]);
    expect(downloaded).toEqual([['Happiness', 4, false, []], ['Stretched', 0, false, []], ['Lifting days', 0, false, [1, 3, 5]]]);
  });

  it('sets, changes and lets goals go, each going with its metric, log or field, and in the download', async () => {
    const life = await areas.create(writerId, { name: 'Life' });
    const happiness = await metrics.create(writerId, life.id, { name: 'Happiness', type: 'rating', frequency: 'month', target: 4 });
    const books = await logs.create(writerId, life.id, { name: 'Books', fields: [{ name: 'Pages', type: 'number' }, { name: 'Author', type: 'text' }] });
    const [pages, author] = books.fields;

    const average = await goals.create(writerId, { metricId: happiness.id, measure: 'average', comparison: 'at_least', target: 4, span: 'year' });
    const read = await goals.create(writerId, { name: 'Read more', logId: books.id, measure: 'count', comparison: 'at_least', target: 20, span: 'year' });
    const months = await goals.create(writerId, { metricId: happiness.id, measure: 'count', comparison: 'at_least', target: 9, span: 'dates', startsOn: '2026-01-01', endsOn: '2026-12-31' });
    const thick = await goals.create(writerId, { logId: books.id, logFieldId: pages.id, measure: 'total', comparison: 'at_least', target: 5000, span: 'year' });
    await expectApiError(goals.create(writerId, { logId: books.id, logFieldId: author.id, measure: 'average', comparison: 'at_least', target: 1, span: 'year' }), BadRequestException, 'LIFE_GOAL_INVALID');
    await expectApiError(goals.create(writerId, { metricId: happiness.id, measure: 'average', comparison: 'at_least', target: 4, span: 'week' }), BadRequestException, 'LIFE_GOAL_INVALID');

    // Another writer sees none of it, and cannot aim at what is not theirs
    const otherId = (await dataSource.getRepository(User).save({ username: 'other', email: 'other@example.com' })).id;
    await expect(goals.list(otherId)).resolves.toEqual({ goals: [], limit: 50 });
    await expectApiError(goals.update(otherId, read.id, { target: 1 }), NotFoundException, 'LIFE_GOAL_NOT_FOUND');
    await expectApiError(goals.create(otherId, { metricId: happiness.id, measure: 'average', comparison: 'at_least', target: 4, span: 'year' }), NotFoundException, 'LIFE_METRIC_NOT_FOUND');
    await expectApiError(goals.create(otherId, { logId: books.id, measure: 'count', comparison: 'at_least', target: 4, span: 'year' }), NotFoundException, 'LIFE_LOG_NOT_FOUND');

    await expect(goals.update(writerId, average.id, { comparison: 'at_most', target: 2.5 })).resolves.toMatchObject({ comparison: 'at_most', target: 2.5 });
    expect((await goals.list(writerId)).goals.map((goal) => goal.id)).toEqual([average.id, read.id, months.id, thick.id]);
    expect(await collectLifeGoalsForDownload(dataSource, writerId)).toEqual([
      expect.objectContaining({ metricId: happiness.id, measure: 'average', comparison: 'at_most', target: '2.500000', span: 'year', startsOn: null }),
      expect.objectContaining({ name: 'Read more', logId: books.id, measure: 'count' }),
      expect.objectContaining({ span: 'dates', startsOn: '2026-01-01', endsOn: '2026-12-31' }),
      expect.objectContaining({ logFieldId: pages.id, measure: 'total' }),
    ]);

    await logs.deleteField(writerId, pages.id);
    expect((await goals.list(writerId)).goals.map((goal) => goal.id)).toEqual([average.id, read.id, months.id]);
    await metrics.delete(writerId, happiness.id);
    expect((await goals.list(writerId)).goals.map((goal) => goal.id)).toEqual([read.id]);
    await goals.delete(writerId, read.id);
    await expect(goals.list(writerId)).resolves.toMatchObject({ goals: [] });
  });

  it('applies the workout program’s planned days with the template', async () => {
    await templates.apply(writerId, { language: 'en', areas: [{ key: 'workout', metrics: ['lifting-days', 'cardio-days', 'days-off', 'motivation'] }] });

    const planned = (await metrics.listAll(writerId)).map((metric) => [metric.name, metric.plannedDays]);
    expect(planned).toEqual([['Lifting days', [1, 3, 5]], ['Cardio days', [2, 4]], ['Days off', [6, 7]], ['Motivation', []]]);
  });
});
