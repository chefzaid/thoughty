import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeDashboard, LifeDashboardWidget, LifeLog, LifeLogField, LifeMetric, LifeSubArea, User } from '@/database/entities';
import { LifeAreasService } from './life-areas.service';
import { LifeDashboardsService } from './life-dashboards.service';
import { collectLifeDashboardsForDownload, collectLifeErpForDownload } from './life-download';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';

describePostgres('PostgreSQL Life ERP dashboards and score weights', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let logs: LifeLogsService;
  let dashboards: LifeDashboardsService;
  let writerId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    dashboards = new LifeDashboardsService(dataSource.getRepository(LifeDashboard), dataSource.getRepository(LifeDashboardWidget), metrics, logs);
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
  });

  it('keeps how much areas and metrics count in the scores, through a redefinition and into the download', async () => {
    const work = await areas.create(writerId, { name: 'Work', scoreWeight: 3 });
    const health = await areas.create(writerId, { name: 'Health' });
    expect(work.scoreWeight).toBe(3);
    expect(health.scoreWeight).toBe(1);
    await expect(areas.update(writerId, health.id, { scoreWeight: 0 })).resolves.toMatchObject({ scoreWeight: 0 });

    const mood = await metrics.create(writerId, work.id, { name: 'Mood', type: 'rating', frequency: 'month', scoreWeight: 2 });
    expect(mood.scoreWeight).toBe(2);
    await expect(metrics.update(writerId, mood.id, { scoreWeight: 5 })).resolves.toMatchObject({ scoreWeight: 5 });
    const { successor } = await metrics.succeed(writerId, mood.id, { name: 'Mood', type: 'rating', frequency: 'month', startsOn: '2026-01-01' });
    expect(successor.scoreWeight).toBe(5);

    const [downloaded] = await collectLifeErpForDownload(dataSource, writerId);
    expect(downloaded).toMatchObject({ name: 'Work', scoreWeight: 3 });
    expect((downloaded.metrics as { scoreWeight: number }[]).map((metric) => metric.scoreWeight)).toEqual([5, 5]);
  });

  it('keeps several dashboards in order, each with its widgets in theirs, going with what they show and with the account', async () => {
    const health = await areas.create(writerId, { name: 'Health' });
    const weight = await metrics.create(writerId, health.id, { name: 'Weight', type: 'number', frequency: 'month' });
    const yearly = await metrics.create(writerId, health.id, { name: 'Checkup', type: 'rating', frequency: 'year' });
    const notes = await metrics.create(writerId, health.id, { name: 'Notes', type: 'text', frequency: 'month' });
    const books = await logs.create(writerId, health.id, { name: 'Books' });

    const overview = await dashboards.create(writerId, {
      name: 'Overview',
      widgets: [{ kind: 'scores', chart: 'heatmap' }, { kind: 'metric', metricId: weight.id }, { kind: 'log', logId: books.id }, { kind: 'moods' }],
    });
    expect(overview.widgets.map((widget) => [widget.kind, widget.position])).toEqual([['scores', 0], ['metric', 1], ['log', 2], ['moods', 3]]);
    const money = await dashboards.create(writerId, { name: 'Money' });
    const latest = await dashboards.addWidget(writerId, money.id, { kind: 'latest', metricId: weight.id });
    await dashboards.addWidget(writerId, money.id, { kind: 'wheel', span: 'quarter' });
    const events = await dashboards.addWidget(writerId, money.id, { kind: 'events' });
    expect(events).toMatchObject({ kind: 'events', metricId: null, logId: null, chart: null, span: null });
    await dashboards.deleteWidget(writerId, events.id);
    await expectApiError(dashboards.addWidget(writerId, money.id, { kind: 'metric', metricId: yearly.id, chart: 'heatmap' }), BadRequestException, 'LIFE_WIDGET_INVALID');
    await expectApiError(dashboards.addWidget(writerId, money.id, { kind: 'latest', metricId: notes.id }), BadRequestException, 'LIFE_WIDGET_INVALID');
    await expectApiError(dashboards.create(writerId, { name: 'Bad', widgets: [{ kind: 'goals', logId: books.id }] }), BadRequestException, 'LIFE_WIDGET_INVALID');

    await expect(dashboards.updateWidget(writerId, latest.id, { kind: 'metric', metricId: weight.id, chart: 'bar' })).resolves.toMatchObject({ kind: 'metric', chart: 'bar' });
    const reordered = await dashboards.reorder(writerId, [money.id, overview.id]);
    expect(reordered.dashboards.map((dashboard) => dashboard.name)).toEqual(['Money', 'Overview']);
    const [scores, chart, log, moods] = overview.widgets;
    const widgetsInOrder = await dashboards.reorderWidgets(writerId, overview.id, [moods!.id, scores!.id, chart!.id, log!.id]);
    expect(widgetsInOrder.widgets.map((widget) => widget.kind)).toEqual(['moods', 'scores', 'metric', 'log']);
    await expectApiError(dashboards.reorderWidgets(writerId, overview.id, [moods!.id]), BadRequestException, 'LIFE_ORDER_INVALID');

    // Another writer reaches none of it
    const otherId = (await dataSource.getRepository(User).save({ username: 'other', email: 'other@example.com' })).id;
    await expectApiError(dashboards.rename(otherId, overview.id, { name: 'Mine' }), NotFoundException, 'LIFE_DASHBOARD_NOT_FOUND');
    await expectApiError(dashboards.deleteWidget(otherId, latest.id), NotFoundException, 'LIFE_WIDGET_NOT_FOUND');
    const theirs = await dashboards.create(otherId, { name: 'Theirs' });
    await expectApiError(dashboards.addWidget(otherId, theirs.id, { kind: 'latest', metricId: weight.id }), NotFoundException, 'LIFE_METRIC_NOT_FOUND');

    // A widget goes with its log and its metric
    await logs.delete(writerId, books.id);
    await metrics.delete(writerId, weight.id);
    const download = await collectLifeDashboardsForDownload(dataSource, writerId);
    expect(download.map((dashboard) => [dashboard.name, (dashboard.widgets as { kind: string }[]).map((widget) => widget.kind)]))
      .toEqual([['Money', ['wheel']], ['Overview', ['moods', 'scores']]]);

    await dashboards.delete(writerId, money.id);
    await expect(dashboards.list(writerId)).resolves.toMatchObject({ dashboards: [{ name: 'Overview' }] });
    await dataSource.getRepository(User).delete({ id: writerId });
    expect(await dataSource.getRepository(LifeDashboardWidget).count()).toBe(0);
  });
});
