import type { LifeGoal, LifeGoalDraft, LifeLog, LifeMetric } from '../../services/api';

/** The goal form's fields, as typed: the subject as `metric:<id>` or `log:<id>`, numbers as text until saved. */
export interface GoalFields {
  subject: string;
  measure: LifeGoal['measure'];
  logFieldId: string;
  comparison: LifeGoal['comparison'];
  target: string;
  span: LifeGoal['span'];
  startsOn: string;
  endsOn: string;
  name: string;
}

/** A field the writer must fix, with the translation key of why. */
export interface GoalProblem {
  readonly field: 'subject' | 'measure' | 'target' | 'dates';
  readonly key: string;
}

export const GOAL_SPANS: readonly LifeGoal['span'][] = ['week', 'month', 'quarter', 'year', 'dates'];
/** The longest name a goal keeps, as the API takes it. */
export const GOAL_NAME_MAX_LENGTH = 80;
const SPAN_ORDER = ['day', 'week', 'month', 'quarter', 'year'];
/** The log fields a goal averages or adds up. */
const MEASURED_FIELDS = new Set(['number', 'money', 'rating']);

/** The metrics a goal can measure: tracked, holding numbers (not a choice or a text). */
export const goalMetrics = (metrics: readonly LifeMetric[]): LifeMetric[] =>
  metrics.filter((metric) => !metric.archived && metric.type !== 'choice' && metric.type !== 'text');

/** The fields of a log a goal averages or adds up. */
export const measuredFields = (log: LifeLog | undefined) => (log?.fields ?? []).filter((field) => MEASURED_FIELDS.has(field.type));

/** The spans that hold whole periods of a metric (any span for a log). */
export const spansFor = (metric: LifeMetric | undefined): LifeGoal['span'][] =>
  GOAL_SPANS.filter((span) => !metric || span === 'dates' || SPAN_ORDER.indexOf(metric.frequency) <= SPAN_ORDER.indexOf(span));

/** Whether a metric's periods can be counted against its target: yes or no counts yes, another needs a target. */
export const countsPeriods = (metric: LifeMetric): boolean => metric.type === 'boolean' || (metric.target !== null && metric.target !== undefined);

/** The subject's metric or log, from the form's choice. */
export function chosenTopic(subject: string, metrics: readonly LifeMetric[], logs: readonly LifeLog[]): { metric?: LifeMetric; log?: LifeLog } {
  const [kind, id] = subject.split(':');
  if (kind === 'metric') return { metric: metrics.find((metric) => metric.id === Number(id)) };
  if (kind === 'log') return { log: logs.find((log) => log.id === Number(id)) };
  return {};
}

/** The fields of a goal being changed, or a new goal: at least, each year. */
export function goalFields(goal?: LifeGoal): GoalFields {
  let subject = '';
  if (goal?.metricId) subject = `metric:${goal.metricId}`;
  else if (goal?.logId) subject = `log:${goal.logId}`;
  return {
    subject,
    measure: goal?.measure ?? 'average',
    logFieldId: goal?.logFieldId ? String(goal.logFieldId) : '',
    comparison: goal?.comparison ?? 'at_least',
    target: goal ? String(goal.target) : '',
    span: goal?.span ?? 'year',
    startsOn: goal?.startsOn ?? '',
    endsOn: goal?.endsOn ?? '',
    name: goal?.name ?? '',
  };
}

/** A typed number, with a comma read as the decimal mark; null when it is not one. */
function numberOf(text: string): number | null {
  const trimmed = text.trim().replace(',', '.');
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed) ? Number(trimmed) : null;
}

/** The first field the writer must fix, or the goal as the API takes it. */
export function goalDraft(fields: GoalFields, metrics: readonly LifeMetric[], logs: readonly LifeLog[]): { problem: GoalProblem } | { draft: LifeGoalDraft } {
  const { metric, log } = chosenTopic(fields.subject, metrics, logs);
  if (!metric && !log) return { problem: { field: 'subject', key: 'lifeGoalSubjectRequired' } };
  if (metric && fields.measure === 'count' && !countsPeriods(metric)) return { problem: { field: 'measure', key: 'lifeGoalNeedsTarget' } };
  const field = log && fields.measure !== 'count' ? measuredFields(log).find((item) => String(item.id) === fields.logFieldId) : undefined;
  if (log && fields.measure !== 'count' && !field) return { problem: { field: 'measure', key: 'lifeGoalFieldRequired' } };
  const target = numberOf(fields.target);
  if (target === null) return { problem: { field: 'target', key: 'lifeGoalTargetRequired' } };
  const span = spansFor(metric).includes(fields.span) ? fields.span : 'year';
  const dates = span === 'dates' ? { startsOn: fields.startsOn, endsOn: fields.endsOn } : { startsOn: null, endsOn: null };
  if (span === 'dates' && (!fields.startsOn || !fields.endsOn || fields.endsOn < fields.startsOn)) return { problem: { field: 'dates', key: 'lifeGoalDatesRequired' } };
  return {
    draft: {
      name: fields.name.trim() || null,
      metricId: metric?.id ?? null,
      logId: log?.id ?? null,
      logFieldId: field?.id ?? null,
      measure: fields.measure,
      comparison: fields.comparison,
      target,
      span,
      ...dates,
    },
  };
}
