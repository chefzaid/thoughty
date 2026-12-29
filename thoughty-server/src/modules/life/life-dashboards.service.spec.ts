import { BadRequestException, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import type { LifeDashboard, LifeDashboardWidget } from '@/database/entities';
import { LIFE_DASHBOARD_LIMIT, LIFE_WIDGET_LIMIT } from './dto';
import { assertWidgetMetric, resolveWidgetFields } from './life-dashboard-widgets';
import { LifeDashboardsService } from './life-dashboards.service';
import { happinessMetric, repositoryDouble } from './life.test-helpers';

/** Expects `run` to throw `400 LIFE_WIDGET_INVALID`. */
const refused = (run: () => unknown) => expectApiError(Promise.resolve().then(run), BadRequestException, 'LIFE_WIDGET_INVALID');

const dashboard = (changes: Partial<LifeDashboard> = {}): LifeDashboard => ({ id: 2, userId: 7, name: 'Overview', position: 0, ...changes }) as LifeDashboard;
const widget = (changes: Partial<LifeDashboardWidget> = {}): LifeDashboardWidget => ({
  id: 5, dashboardId: 2, kind: 'metric', metricId: 12, logId: null, chart: 'line', span: null, position: 0, ...changes,
}) as LifeDashboardWidget;

describe('resolveWidgetFields', () => {
  it('gives each kind what it reads, with a default chart and periods', () => {
    expect(resolveWidgetFields({ kind: 'metric', metricId: 12 }, null)).toEqual({ kind: 'metric', metricId: 12, logId: null, chart: 'line', span: null });
    expect(resolveWidgetFields({ kind: 'latest', metricId: 12 }, null)).toEqual({ kind: 'latest', metricId: 12, logId: null, chart: null, span: null });
    expect(resolveWidgetFields({ kind: 'scores', chart: 'heatmap' }, null)).toEqual({ kind: 'scores', metricId: null, logId: null, chart: 'heatmap', span: 'month' });
    expect(resolveWidgetFields({ kind: 'wheel' }, null)).toEqual({ kind: 'wheel', metricId: null, logId: null, chart: null, span: 'year' });
    expect(resolveWidgetFields({ kind: 'log', logId: 4 }, null)).toMatchObject({ logId: 4 });
    expect(resolveWidgetFields({ kind: 'moods', metricId: null }, null)).toEqual({ kind: 'moods', metricId: null, logId: null, chart: null, span: null });
    expect(resolveWidgetFields({ kind: 'events' }, null)).toEqual({ kind: 'events', metricId: null, logId: null, chart: null, span: null });
  });

  it('refuses a field the kind does not read, a missing metric or log, and no kind', async () => {
    await refused(() => resolveWidgetFields({ kind: 'goals', metricId: 12 }, null));
    await refused(() => resolveWidgetFields({ kind: 'wheel', chart: 'line' }, null));
    await refused(() => resolveWidgetFields({ kind: 'events', span: 'year' }, null));
    await refused(() => resolveWidgetFields({ kind: 'metric' }, null));
    await refused(() => resolveWidgetFields({ kind: 'log' }, null));
    await refused(() => resolveWidgetFields({ chart: 'bar' }, null));
  });

  it('keeps what a change leaves out, and starts afresh with a new kind', () => {
    const current = { kind: 'metric', metricId: 12, logId: null, chart: 'bar', span: null } as const;
    expect(resolveWidgetFields({ chart: 'heatmap' }, current)).toEqual({ ...current, chart: 'heatmap' });
    expect(resolveWidgetFields({ metricId: 14 }, current)).toEqual({ ...current, metricId: 14 });
    expect(resolveWidgetFields({ kind: 'scores' }, current)).toEqual({ kind: 'scores', metricId: null, logId: null, chart: 'line', span: 'month' });
  });

  it('shows a metric holding numbers, a heatmap tracked quarterly or more often, and a calendar for daily metrics', async () => {
    const fields = { kind: 'metric', metricId: 12, logId: null, chart: 'heatmap', span: null } as const;
    expect(() => assertWidgetMetric(fields, { type: 'rating', frequency: 'month' })).not.toThrow();
    await refused(() => assertWidgetMetric(fields, { type: 'rating', frequency: 'year' }));
    await refused(() => assertWidgetMetric({ ...fields, chart: 'line' }, { type: 'choice', frequency: 'month' }));
    expect(() => assertWidgetMetric({ ...fields, chart: 'line' }, { type: 'number', frequency: 'year' })).not.toThrow();
    expect(() => assertWidgetMetric({ ...fields, chart: 'calendar' }, { type: 'boolean', frequency: 'day' })).not.toThrow();
    await refused(() => assertWidgetMetric({ ...fields, chart: 'calendar' }, { type: 'rating', frequency: 'month' }));
    await refused(() => resolveWidgetFields({ kind: 'scores', chart: 'calendar' }, null));
  });
});

describe('LifeDashboardsService', () => {
  let dashboards: ReturnType<typeof repositoryDouble>;
  let widgets: ReturnType<typeof repositoryDouble>;
  let metrics: { findOwn: jest.Mock };
  let logs: { findOwn: jest.Mock };
  let service: LifeDashboardsService;

  beforeEach(() => {
    dashboards = repositoryDouble();
    widgets = repositoryDouble();
    metrics = { findOwn: jest.fn().mockResolvedValue(happinessMetric()) };
    logs = { findOwn: jest.fn().mockResolvedValue({ id: 4 }) };
    service = new LifeDashboardsService(dashboards.repository as never, widgets.repository as never, metrics as never, logs as never);
  });

  it('lists the dashboards in their order, each with its widgets', async () => {
    dashboards.repository.find.mockResolvedValue([dashboard(), dashboard({ id: 3, name: 'Money', position: 1 })]);
    widgets.repository.find.mockResolvedValue([widget(), widget({ id: 6, dashboardId: 3, kind: 'goals', metricId: null, chart: null })]);

    const list = await service.list(7);

    expect(list).toEqual({
      dashboards: [
        { id: 2, name: 'Overview', position: 0, widgets: [{ id: 5, dashboardId: 2, kind: 'metric', metricId: 12, logId: null, chart: 'line', span: null, position: 0 }] },
        { id: 3, name: 'Money', position: 1, widgets: [expect.objectContaining({ id: 6, kind: 'goals' })] },
      ],
      limit: LIFE_DASHBOARD_LIMIT,
      widgetLimit: LIFE_WIDGET_LIMIT,
    });
    expect(dashboards.repository.find).toHaveBeenCalledWith({ where: { userId: 7 }, order: { position: 'ASC', id: 'ASC' } });
    dashboards.repository.find.mockResolvedValue([]);
    widgets.repository.find.mockClear();
    await expect(service.list(7)).resolves.toMatchObject({ dashboards: [] });
    expect(widgets.repository.find).not.toHaveBeenCalled();
  });

  it('adds a dashboard with its first widgets under the writer’s lock, up to the limit', async () => {
    const saved = (value: object) => (Array.isArray(value) ? value.map((each: object, id) => ({ id: id + 10, ...each })) : { id: 2, ...value });
    dashboards.repository.save.mockImplementation((async (value: object) => saved(value)) as never);

    const created = await service.create(7, { name: 'Overview', widgets: [{ kind: 'scores' }, { kind: 'metric', metricId: 12, chart: 'bar' }] });

    expect(created).toMatchObject({ id: 2, name: 'Overview', position: 2, widgets: [{ id: 10, kind: 'scores', span: 'month', position: 0 }, { id: 11, kind: 'metric', chart: 'bar', position: 1 }] });
    expect(dashboards.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_dashboards', 7]);
    expect(metrics.findOwn).toHaveBeenCalledWith(7, 12);
    dashboards.repository.count.mockResolvedValue(LIFE_DASHBOARD_LIMIT);
    await expectApiError(service.create(7, { name: 'More' }), BadRequestException, 'LIFE_DASHBOARD_LIMIT_REACHED');
  });

  it('checks each widget before anything is written: its metric or log is the writer’s', async () => {
    metrics.findOwn.mockRejectedValue(apiError(NotFoundException, 'LIFE_METRIC_NOT_FOUND'));
    await expectApiError(service.create(7, { name: 'Overview', widgets: [{ kind: 'latest', metricId: 99 }] }), NotFoundException, 'LIFE_METRIC_NOT_FOUND');
    expect(dashboards.repository.save).not.toHaveBeenCalled();
    logs.findOwn.mockRejectedValue(apiError(NotFoundException, 'LIFE_LOG_NOT_FOUND'));
    dashboards.repository.findOne.mockResolvedValue(dashboard());
    await expectApiError(service.addWidget(7, 2, { kind: 'log', logId: 99 }), NotFoundException, 'LIFE_LOG_NOT_FOUND');
  });

  it('renames, reorders and deletes the writer’s own dashboards', async () => {
    dashboards.repository.findOne.mockResolvedValue(dashboard());
    await expect(service.rename(7, 2, { name: 'Life' })).resolves.toMatchObject({ id: 2, name: 'Life', widgets: [] });
    dashboards.repository.find.mockResolvedValueOnce([{ id: 2 }, { id: 3 }]);
    await service.reorder(7, [3, 2]);
    expect(dashboards.manager.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE life_dashboards AS item'), [[3, 2]]);
    dashboards.repository.find.mockResolvedValueOnce([{ id: 2 }, { id: 3 }]);
    await expectApiError(service.reorder(7, [3]), BadRequestException, 'LIFE_ORDER_INVALID');
    await expect(service.delete(7, 2)).resolves.toEqual({ success: true });
    expect(dashboards.repository.delete).toHaveBeenCalledWith({ id: 2 });
    dashboards.repository.findOne.mockResolvedValue(null);
    await expectApiError(service.delete(7, 9), NotFoundException, 'LIFE_DASHBOARD_NOT_FOUND');
  });

  it('adds widgets last on a dashboard under its lock, up to the limit', async () => {
    dashboards.repository.findOne.mockResolvedValue(dashboard());

    await expect(service.addWidget(7, 2, { kind: 'wheel', span: 'quarter' })).resolves.toMatchObject({ id: 3, dashboardId: 2, kind: 'wheel', span: 'quarter', position: 2 });
    expect(widgets.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_dashboard_widgets', 2]);
    metrics.findOwn.mockResolvedValueOnce(happinessMetric({ frequency: 'year' }));
    await expectApiError(service.addWidget(7, 2, { kind: 'metric', metricId: 12, chart: 'heatmap' }), BadRequestException, 'LIFE_WIDGET_INVALID');
    await expectApiError(service.addWidget(7, 2, { kind: 'metric', metricId: 12, chart: 'stacked' }), BadRequestException, 'LIFE_WIDGET_INVALID');
    await expect(service.addWidget(7, 2, { kind: 'scores', chart: 'stacked', span: 'month' })).resolves.toMatchObject({ kind: 'scores', chart: 'stacked', span: 'month' });
    await expect(service.addWidget(7, 2, { kind: 'metric', metricId: 12, chart: 'pie' })).resolves.toMatchObject({ kind: 'metric', metricId: 12, chart: 'pie' });
    metrics.findOwn.mockResolvedValueOnce(happinessMetric({ frequency: 'day' }));
    await expect(service.addWidget(7, 2, { kind: 'metric', metricId: 12, chart: 'calendar' })).resolves.toMatchObject({ kind: 'metric', metricId: 12, chart: 'calendar' });
    await expectApiError(service.addWidget(7, 2, { kind: 'metric', metricId: 12, chart: 'calendar' }), BadRequestException, 'LIFE_WIDGET_INVALID');
    await expectApiError(service.addWidget(7, 2, { kind: 'scores', chart: 'calendar', span: 'month' }), BadRequestException, 'LIFE_WIDGET_INVALID');
    widgets.repository.count.mockResolvedValue(LIFE_WIDGET_LIMIT);
    await expectApiError(service.addWidget(7, 2, { kind: 'goals' }), BadRequestException, 'LIFE_WIDGET_LIMIT_REACHED');
  });

  it('changes, reorders and deletes the widgets of the writer’s dashboards', async () => {
    widgets.queryBuilder.getOne.mockResolvedValue(widget());
    await expect(service.updateWidget(7, 5, { chart: 'bar' })).resolves.toMatchObject({ id: 5, kind: 'metric', metricId: 12, chart: 'bar' });
    expect(widgets.queryBuilder.where).toHaveBeenCalledWith('widget.id = :id AND dashboard.user_id = :userId', { id: 5, userId: 7 });
    await expect(service.deleteWidget(7, 5)).resolves.toEqual({ success: true });
    widgets.queryBuilder.getOne.mockResolvedValue(null);
    await expectApiError(service.updateWidget(7, 9, { chart: 'bar' }), NotFoundException, 'LIFE_WIDGET_NOT_FOUND');

    dashboards.repository.findOne.mockResolvedValue(dashboard());
    widgets.repository.find.mockResolvedValueOnce([{ id: 5 }, { id: 6 }]).mockResolvedValueOnce([widget({ id: 6, position: 0 }), widget({ position: 1 })]);
    await expect(service.reorderWidgets(7, 2, [6, 5])).resolves.toMatchObject({ widgets: [{ id: 6 }, { id: 5 }] });
    expect(widgets.manager.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE life_dashboard_widgets AS item'), [[6, 5]]);
  });
});
