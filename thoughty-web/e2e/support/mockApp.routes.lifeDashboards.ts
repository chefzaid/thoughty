import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockLifeState } from './mockApp.routes.life';

type Schemas = components['schemas'];
type Widget = Schemas['LifeWidgetResponseDto'];
type WidgetDraft = Schemas['CreateLifeWidgetDto'];
/** A dashboard as kept, with its widgets in their order. */
export type MockLifeDashboard = Schemas['LifeDashboardResponseDto'];
type Refusal = { status: number; code: string };

const DASHBOARD_LIMIT = 10;
const WIDGET_LIMIT = 20;
/** What each kind reads, with the chart and periods it takes when none is given, as `life-dashboard-widgets.ts` says. */
const KIND_NEEDS: Record<Widget['kind'], { metric?: true; log?: true; chart?: Widget['chart']; span?: Widget['span'] }> = {
  metric: { metric: true, chart: 'line' },
  latest: { metric: true },
  scores: { chart: 'line', span: 'month' },
  wheel: { span: 'year' },
  log: { log: true },
  goals: {},
  habits: {},
  activity: {},
  moods: {},
  events: {},
  tags: {},
};

const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;
const isRefusal = (value: object): value is Refusal => 'code' in value;
const widgetsOf = (life: MockLifeState) => life.dashboards.flatMap((dashboard) => dashboard.widgets);

/** The dashboards with their widgets, once those whose metric or log is gone have gone with it, as the table's cascades take them. */
function keptDashboards(life: MockLifeState): MockLifeDashboard[] {
  for (const dashboard of life.dashboards) {
    dashboard.widgets = dashboard.widgets.filter((widget) => (widget.metricId === null || life.metrics.some((metric) => metric.id === widget.metricId))
      && (widget.logId === null || life.logs.some((log) => log.id === widget.logId)));
    dashboard.widgets.forEach((widget, position) => { widget.position = position; });
  }
  life.dashboards.sort((left, right) => left.position - right.position);
  return life.dashboards;
}

/** A widget's fields after `changes`, or why the API refuses them. */
function checkedWidget(life: MockLifeState, changes: Partial<WidgetDraft>, current: Widget | null): Omit<Widget, 'id' | 'dashboardId' | 'position'> | Refusal {
  const kind = changes.kind ?? current?.kind;
  if (!kind) return { status: 400, code: 'LIFE_WIDGET_INVALID' };
  const kept = current?.kind === kind ? current : null;
  const needs = KIND_NEEDS[kind];
  const pick = <K extends 'metricId' | 'logId' | 'chart' | 'span'>(key: K, wanted: boolean, fallback: Widget[K]): Widget[K] | Refusal => {
    const given = changes[key];
    if (!wanted) return given !== undefined && given !== null ? { status: 400, code: 'LIFE_WIDGET_INVALID' } : (null as Widget[K]);
    if (given !== undefined && given !== null) return given as Widget[K];
    return (kept?.[key] ?? fallback) as Widget[K];
  };
  const fields = {
    metricId: pick('metricId', needs.metric === true, null),
    logId: pick('logId', needs.log === true, null),
    chart: pick('chart', needs.chart !== undefined, needs.chart ?? null),
    span: pick('span', needs.span !== undefined, needs.span ?? null),
  };
  const refusal = Object.values(fields).find((value): value is Refusal => value !== null && typeof value === 'object');
  if (refusal) return refusal;
  const { metricId, logId, chart, span } = fields as { metricId: number | null; logId: number | null; chart: Widget['chart']; span: Widget['span'] };
  if ((needs.metric && metricId === null) || (needs.log && logId === null)) return { status: 400, code: 'LIFE_WIDGET_INVALID' };
  if (metricId !== null) {
    const metric = life.metrics.find((item) => item.id === metricId);
    if (!metric) return { status: 404, code: 'LIFE_METRIC_NOT_FOUND' };
    if (metric.type === 'choice' || metric.type === 'text' || (chart === 'heatmap' && metric.frequency === 'year')) return { status: 400, code: 'LIFE_WIDGET_INVALID' };
  }
  if (logId !== null && !life.logs.some((log) => log.id === logId)) return { status: 404, code: 'LIFE_LOG_NOT_FOUND' };
  return { kind, metricId, logId, chart, span };
}

/** Whether `ids` holds each of `existing` once, as the API asks of a new order. */
const exactOrder = (existing: readonly number[], ids: readonly number[]) =>
  ids.length === existing.length && new Set(ids).size === ids.length && ids.every((id) => existing.includes(id));

const list = (life: MockLifeState) => ({ dashboards: keptDashboards(life), limit: DASHBOARD_LIMIT, widgetLimit: WIDGET_LIMIT });

/** `/api/life/dashboards` and `/api/life/widgets/:id` as the API answers them (slice 13). */
export async function handleLifeDashboardRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const life = state.life;
  const method = request.method();
  const refuse = (refusal: Refusal) => fulfillApiError(route, refusal.status, refusal.code, 'This widget cannot show that');
  if (pathname === '/api/life/dashboards') {
    if (method === 'GET') {
      await fulfillJson(route, list(life));
      return true;
    }
    if (method !== 'POST') return false;
    const draft = request.postDataJSON() as Schemas['CreateLifeDashboardDto'];
    if (keptDashboards(life).length >= DASHBOARD_LIMIT) {
      await fulfillApiError(route, 400, 'LIFE_DASHBOARD_LIMIT_REACHED', 'Dashboard limit reached');
      return true;
    }
    const checked = (draft.widgets ?? []).map((widget) => checkedWidget(life, widget, null));
    const refusal = checked.find(isRefusal);
    if (refusal) {
      await refuse(refusal);
      return true;
    }
    const id = nextId(life.dashboards);
    let widgetId = nextId(widgetsOf(life));
    const dashboard: MockLifeDashboard = {
      id,
      name: draft.name.trim(),
      position: Math.max(-1, ...life.dashboards.map((item) => item.position)) + 1,
      widgets: (checked as Omit<Widget, 'id' | 'dashboardId' | 'position'>[]).map((fields, position) => ({ id: widgetId++, dashboardId: id, ...fields, position })),
    };
    life.dashboards.push(dashboard);
    await fulfillJson(route, dashboard, { status: 201 });
    return true;
  }
  if (pathname === '/api/life/dashboards/order' && method === 'PUT') {
    const { ids } = request.postDataJSON() as { ids: number[] };
    if (!exactOrder(life.dashboards.map((dashboard) => dashboard.id), ids)) {
      await fulfillApiError(route, 400, 'LIFE_ORDER_INVALID', 'The new order must list every item once');
      return true;
    }
    for (const dashboard of life.dashboards) dashboard.position = ids.indexOf(dashboard.id);
    await fulfillJson(route, list(life));
    return true;
  }
  const dashboardMatch = /^\/api\/life\/dashboards\/(\d+)(\/widgets(?:\/order)?)?$/.exec(pathname);
  if (dashboardMatch) {
    const dashboard = keptDashboards(life).find((item) => item.id === Number(dashboardMatch[1]));
    if (!dashboard) {
      await fulfillApiError(route, 404, 'LIFE_DASHBOARD_NOT_FOUND', 'Dashboard not found');
      return true;
    }
    const part = dashboardMatch[2];
    if (part === undefined && method === 'PATCH') {
      dashboard.name = (request.postDataJSON() as { name: string }).name.trim();
      await fulfillJson(route, dashboard);
    } else if (part === undefined && method === 'DELETE') {
      life.dashboards = life.dashboards.filter((item) => item.id !== dashboard.id);
      await fulfillJson(route, { success: true });
    } else if (part === '/widgets' && method === 'POST') {
      if (dashboard.widgets.length >= WIDGET_LIMIT) {
        await fulfillApiError(route, 400, 'LIFE_WIDGET_LIMIT_REACHED', 'Widget limit reached');
        return true;
      }
      const checked = checkedWidget(life, request.postDataJSON() as WidgetDraft, null);
      if (isRefusal(checked)) {
        await refuse(checked);
        return true;
      }
      const widget = { id: nextId(widgetsOf(life)), dashboardId: dashboard.id, ...checked, position: dashboard.widgets.length };
      dashboard.widgets.push(widget);
      await fulfillJson(route, widget, { status: 201 });
    } else if (part === '/widgets/order' && method === 'PUT') {
      const { ids } = request.postDataJSON() as { ids: number[] };
      if (!exactOrder(dashboard.widgets.map((widget) => widget.id), ids)) {
        await fulfillApiError(route, 400, 'LIFE_ORDER_INVALID', 'The new order must list every item once');
        return true;
      }
      dashboard.widgets = ids.map((id, position) => ({ ...dashboard.widgets.find((widget) => widget.id === id)!, position }));
      await fulfillJson(route, dashboard);
    } else return false;
    return true;
  }
  const widgetMatch = /^\/api\/life\/widgets\/(\d+)$/.exec(pathname);
  if (!widgetMatch || (method !== 'PATCH' && method !== 'DELETE')) return false;
  const dashboard = keptDashboards(life).find((item) => item.widgets.some((widget) => widget.id === Number(widgetMatch[1])));
  const widget = dashboard?.widgets.find((item) => item.id === Number(widgetMatch[1]));
  if (!dashboard || !widget) {
    await fulfillApiError(route, 404, 'LIFE_WIDGET_NOT_FOUND', 'Widget not found');
    return true;
  }
  if (method === 'DELETE') {
    dashboard.widgets = dashboard.widgets.filter((item) => item.id !== widget.id);
    await fulfillJson(route, { success: true });
    return true;
  }
  const checked = checkedWidget(life, request.postDataJSON() as Partial<WidgetDraft>, widget);
  if (isRefusal(checked)) {
    await refuse(checked);
    return true;
  }
  Object.assign(widget, checked);
  await fulfillJson(route, widget);
  return true;
}
