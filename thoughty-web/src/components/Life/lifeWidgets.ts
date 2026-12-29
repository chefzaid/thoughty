import type { LifeEvent, LifeLog, LifeLogItem, LifeMetric, LifeWidget, LifeWidgetChart, LifeWidgetDraft, LifeWidgetKind, LifeWidgetSpan } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { isLogged } from './lifeLogs';
import { hasAverage } from './lifeStats';

/**
 * The dashboards' widgets (ADR 0029 › Area scores and dashboards): what each kind reads and how it is named, the widgets
 * a first dashboard starts with, and which areas' values a dashboard needs.
 */
export const LIFE_WIDGET_KINDS: readonly LifeWidgetKind[] = ['scores', 'wheel', 'metric', 'latest', 'log', 'goals', 'habits', 'events', 'activity', 'moods', 'tags'];
export const LIFE_WIDGET_CHARTS: readonly LifeWidgetChart[] = ['line', 'bar', 'stacked', 'pie', 'heatmap', 'calendar'];
export const LIFE_WIDGET_SPANS: readonly LifeWidgetSpan[] = ['month', 'quarter', 'year'];

/** Kinds that show a metric, and those that show a log. */
export const showsMetric = (kind: LifeWidgetKind): boolean => kind === 'metric' || kind === 'latest';
/** Kinds drawn as a chart chosen by the writer, and those reading periods of a span. */
export const hasChart = (kind: LifeWidgetKind): boolean => kind === 'metric' || kind === 'scores';
export const hasSpan = (kind: LifeWidgetKind): boolean => kind === 'scores' || kind === 'wheel';

/** The metrics a widget can show: tracked ones holding numbers; a heatmap needs quarterly or more often, a calendar daily. */
export function widgetMetrics(metrics: readonly LifeMetric[], chart: LifeWidgetChart | null): LifeMetric[] {
  return metrics.filter((metric) =>
    !metric.archived
    && hasAverage(metric)
    && !(chart === 'heatmap' && metric.frequency === 'year')
    && !(chart === 'calendar' && metric.frequency !== 'day'));
}

/** The widgets a writer's first dashboard starts with: the scores, the wheel, the goals, the habits, and the journal's activity and moods. */
export const STARTER_WIDGETS: readonly LifeWidgetDraft[] = [
  { kind: 'scores', chart: 'line', span: 'month' },
  { kind: 'wheel', span: 'year' },
  { kind: 'goals' },
  { kind: 'habits' },
  { kind: 'activity' },
  { kind: 'moods' },
];

/** A widget's title: its metric's or log's name, or what it shows. */
export function widgetTitle(widget: Pick<LifeWidget, 'kind' | 'metricId' | 'logId' | 'span'>, metrics: readonly LifeMetric[], logs: readonly LifeLog[], t: TranslationFunction): string {
  if (showsMetric(widget.kind)) return metrics.find((metric) => metric.id === widget.metricId)?.name ?? t('lifeWidgetGone');
  if (widget.kind === 'log') return logs.find((log) => log.id === widget.logId)?.name ?? t('lifeWidgetGone');
  if (widget.kind === 'scores') return t(`lifeScoresBy_${widget.span ?? 'month'}`);
  return t(`lifeWidget_${widget.kind}`);
}

/** The last periods a scores widget draws: a year of months, two years of quarters, or every year. */
export const SCORES_WIDGET_PERIODS: Record<LifeWidgetSpan, number> = { month: 12, quarter: 8, year: Number.POSITIVE_INFINITY };

/** How many of a log's latest items, or of the latest life events, a widget lists. */
export const LOG_WIDGET_ITEMS = 5;

/** The latest life events, the most recent first (by day, then the later mark). */
export function latestEvents(events: readonly LifeEvent[], count = LOG_WIDGET_ITEMS): LifeEvent[] {
  return [...events].sort((left, right) => right.date.localeCompare(left.date) || right.id - left.id).slice(0, count);
}

/** A log's latest items done or under way, the most recent first (by their last day, or the day they happened). */
export function latestItems(items: readonly LifeLogItem[], count = LOG_WIDGET_ITEMS): LifeLogItem[] {
  const day = (item: LifeLogItem) => item.endedOn ?? item.occurredOn ?? '';
  return items.filter(isLogged).sort((left, right) => day(right).localeCompare(day(left)) || right.id - left.id).slice(0, count);
}

/**
 * The areas whose values a dashboard's widgets read: a metric's own for a chart or a latest value, and the habits' areas
 * for the habits. The scores and the wheel read every area with a score (`useLifeScoreData`), the goals theirs.
 */
export function widgetAreaIds(widgets: readonly Pick<LifeWidget, 'kind' | 'metricId'>[], metrics: readonly LifeMetric[]): number[] {
  const ids = new Set<number>();
  for (const widget of widgets) {
    const metric = showsMetric(widget.kind) ? metrics.find((each) => each.id === widget.metricId) : undefined;
    if (metric) ids.add(metric.areaId);
    if (widget.kind === 'habits') metrics.filter((each) => each.habit && !each.archived).forEach((each) => ids.add(each.areaId));
  }
  return [...ids].sort((left, right) => left - right);
}
