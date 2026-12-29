import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeDashboardWidget, LifeMetric, LifeWidgetChart, LifeWidgetKind, LifeWidgetSpan } from '@/database/entities';
import type { CreateLifeWidgetDto, LifeWidgetResponseDto, UpdateLifeWidgetDto } from './dto';
import { holdsNumbers } from './life-metric-definition';

/** A widget's fields as checked and kept. */
export interface LifeWidgetFields {
  kind: LifeWidgetKind;
  metricId: number | null;
  logId: number | null;
  chart: LifeWidgetChart | null;
  span: LifeWidgetSpan | null;
}

/** What each kind of widget reads: a metric, a log, a chart and periods, each with what it takes when none is given. */
const KIND_NEEDS: Record<LifeWidgetKind, { metric?: true; log?: true; chart?: LifeWidgetChart; span?: LifeWidgetSpan }> = {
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

const invalid = (message: string) => apiError(BadRequestException, 'LIFE_WIDGET_INVALID', message);

/**
 * A widget's fields after `changes`, from `current` (none for a new widget). A new kind starts afresh; a field the kind
 * does not read is refused when given (`400 LIFE_WIDGET_INVALID`) and let go when kept from before; a chart or periods
 * the kind reads take its default when none is given; a metric or a log it reads must be named.
 */
export function resolveWidgetFields(changes: CreateLifeWidgetDto | UpdateLifeWidgetDto, current: LifeWidgetFields | null): LifeWidgetFields {
  const kind = changes.kind ?? current?.kind;
  if (!kind) throw invalid('A widget has a kind');
  const kept = current && current.kind === kind ? current : null;
  const needs = KIND_NEEDS[kind];
  const pick = <K extends 'metricId' | 'logId' | 'chart' | 'span'>(key: K, wanted: boolean, fallback: LifeWidgetFields[K]): LifeWidgetFields[K] => {
    const given = changes[key];
    if (!wanted) {
      if (given !== undefined && given !== null) throw invalid(`A ${kind} widget takes no ${key}`);
      return null as LifeWidgetFields[K];
    }
    if (given !== undefined && given !== null) return given as LifeWidgetFields[K];
    return (kept?.[key] ?? fallback) as LifeWidgetFields[K];
  };
  const fields: LifeWidgetFields = {
    kind,
    metricId: pick('metricId', needs.metric === true, null),
    logId: pick('logId', needs.log === true, null),
    chart: pick('chart', needs.chart !== undefined, needs.chart ?? null),
    span: pick('span', needs.span !== undefined, needs.span ?? null),
  };
  if (needs.metric && fields.metricId === null) throw invalid(`A ${kind} widget shows a metric`);
  if (needs.log && fields.logId === null) throw invalid('A log widget shows a log');
  if (kind === 'metric' && fields.chart === 'stacked') throw invalid('A stacked chart compares multiple areas on a scores widget');
  if (kind === 'scores' && fields.chart === 'calendar') throw invalid('A calendar chart shows a daily metric');
  return fields;
}

/**
 * Whether a widget can show its metric: one holding numbers (not a choice or a text); a heatmap reads a metric by month
 * or by quarter, so a yearly one has none, and a calendar reads a daily metric (`400 LIFE_WIDGET_INVALID`).
 */
export function assertWidgetMetric(fields: LifeWidgetFields, metric: Pick<LifeMetric, 'type' | 'frequency'>): void {
  if (!holdsNumbers(metric.type)) throw invalid('A widget shows a metric holding numbers');
  if (fields.chart === 'heatmap' && metric.frequency === 'year') throw invalid('A heatmap shows a metric tracked quarterly or more often');
  if (fields.chart === 'calendar' && metric.frequency !== 'day') throw invalid('A calendar chart shows a daily metric');
}

/** The fields a widget has now. */
export const widgetFieldsOf = (widget: LifeDashboardWidget): LifeWidgetFields => ({
  kind: widget.kind,
  metricId: widget.metricId,
  logId: widget.logId,
  chart: widget.chart,
  span: widget.span,
});

export function toLifeWidgetResponse(widget: LifeDashboardWidget): LifeWidgetResponseDto {
  return { id: widget.id, dashboardId: widget.dashboardId, ...widgetFieldsOf(widget), position: widget.position };
}
