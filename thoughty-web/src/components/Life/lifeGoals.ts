import type { LifeGoal, LifeLogItem, LifeMetric, LifeValue } from '../../services/api';
import { periodBounds } from './lifeDates';
import { anchorOf } from './lifeRollups';
import { periodOfDay, periodsFrom, shiftPeriod } from './lifeSequence';
import { valueOf } from './lifeLogs';

/**
 * Goals on metrics and logs (ADR 0029 › Goals, targets and habits): their span, how far along they are and a gentle word
 * on the pace, worked out in the browser from the values and items the pages read, as the scores are. Nothing here
 * blames: a goal behind its pace says how much would keep it on track, and one that ended says where it ended.
 */
export type LifeGoalState = 'reached' | 'onTrack' | 'behind' | 'over' | 'ended' | 'noData';

/** The days a goal covers now: the writer's current week, month, quarter or year, or the goal's own two days. */
export interface LifeGoalSpan {
  readonly first: string;
  readonly last: string;
}

export interface LifeGoalProgress {
  readonly span: LifeGoalSpan;
  /** The average, the total or the count so far; null for an average with nothing to average yet. */
  readonly current: number | null;
  /** What the pace asks for by now (the target spread over the span gone by), for a total or a count; null otherwise. */
  readonly expected: number | null;
  readonly state: LifeGoalState;
}

/** A total or a count this far below its pace (or above it, for a limit) is behind; closer is on track. */
const PACE_MARGIN = 0.1;
const DAY_MS = 86_400_000;
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

/** The days a goal covers on the writer's day `today`. */
export function goalSpan(goal: Pick<LifeGoal, 'span' | 'startsOn' | 'endsOn'>, today: string): LifeGoalSpan {
  if (goal.span === 'dates') return { first: goal.startsOn ?? today, last: goal.endsOn ?? today };
  return periodBounds(goal.span, periodOfDay(goal.span, today));
}

/** Whether a metric's value meets its target (at least it when higher is better, at most when lower), or is yes. */
export function meetsTarget(metric: Pick<LifeMetric, 'type' | 'target' | 'direction'>, value: number): boolean {
  if (metric.type === 'boolean') return value === 1;
  if (metric.target === null || metric.target === undefined) return false;
  return metric.direction === 'lower' ? value <= metric.target : value >= metric.target;
}

/** The numbers a goal measures: a metric's values in the span (each period by its day), or a log's items done in it. */
export interface LifeGoalSubject {
  readonly metric?: LifeMetric;
  readonly values?: Iterable<LifeValue>;
  readonly items?: readonly LifeLogItem[];
}

/** The day a log item counts on: its last day, or the day it happened. */
const itemDay = (item: Pick<LifeLogItem, 'occurredOn' | 'endedOn'>): string | null => item.endedOn ?? item.occurredOn ?? null;

/** The goal's measure so far, from the numbers in its span: an average (null for none), a total or a count. */
function measured(goal: LifeGoal, subject: LifeGoalSubject, span: LifeGoalSpan): number | null {
  const within = (day: string | null) => day !== null && day >= span.first && day <= span.last;
  let numbers: number[];
  if (goal.metricId !== null) {
    const metric = subject.metric;
    if (!metric) return null;
    numbers = [...subject.values ?? []]
      .filter((value) => value.metricId === metric.id && !value.notApplicable && value.value !== null && within(anchorOf(metric.frequency, value.period)))
      .map((value) => value.value!);
    if (goal.measure === 'count') return numbers.filter((value) => meetsTarget(metric, value)).length;
  } else {
    const done = (subject.items ?? []).filter((item) => item.status === 'done' && within(itemDay(item)));
    if (goal.measure === 'count') return done.length;
    numbers = done.flatMap((item) => {
      const value = goal.logFieldId === null ? undefined : valueOf(item, goal.logFieldId)?.value;
      return value === null || value === undefined ? [] : [value];
    });
  }
  const total = numbers.reduce((sum, value) => sum + value, 0);
  if (goal.measure === 'total') return total;
  return numbers.length === 0 ? null : total / numbers.length;
}

/**
 * How much of the span has gone by on `today`, from 0 to 1: for a metric, the share of its periods in the span that
 * are over (a period still open is not asked for yet); for a log, the share of its days before today.
 */
function elapsed(span: LifeGoalSpan, today: string, metric: LifeMetric | undefined): number {
  if (today <= span.first) return 0;
  if (today > span.last) return 1;
  if (!metric) return (dayNumber(today) - dayNumber(span.first)) / (dayNumber(span.last) - dayNumber(span.first) + 1);
  const periods = periodsFrom(metric.frequency, periodOfDay(metric.frequency, span.first), periodOfDay(metric.frequency, span.last))
    .filter((period) => { const day = anchorOf(metric.frequency, period); return day >= span.first && day <= span.last; });
  if (periods.length === 0) return 0;
  return periods.filter((period) => periodBounds(metric.frequency, period).last < today).length / periods.length;
}

/** A goal's progress on the writer's day `today`. */
export function goalProgress(goal: LifeGoal, subject: LifeGoalSubject, today: string): LifeGoalProgress {
  const span = goalSpan(goal, today);
  const ended = today > span.last;
  const value = measured(goal, subject, span);
  const atLeast = goal.comparison === 'at_least';
  if (goal.measure === 'average') {
    if (value === null) return { span, current: null, expected: null, state: 'noData' };
    const met = atLeast ? value >= goal.target : value <= goal.target;
    let state: LifeGoalState = met ? 'onTrack' : 'behind';
    if (ended) state = met ? 'reached' : 'ended';
    return { span, current: value, expected: null, state };
  }
  const current = value ?? 0;
  const expected = goal.target * elapsed(span, today, goal.metricId === null ? undefined : subject.metric);
  let state: LifeGoalState;
  if (atLeast) {
    if (current >= goal.target) state = 'reached';
    else if (ended) state = 'ended';
    else state = current < expected * (1 - PACE_MARGIN) ? 'behind' : 'onTrack';
  } else if (current > goal.target) {
    state = 'over';
  } else if (ended) {
    state = 'reached';
  } else {
    state = current > expected * (1 + PACE_MARGIN) && expected > 0 ? 'behind' : 'onTrack';
  }
  return { span, current, expected, state };
}

/** The first day of the next span of a recurring goal, when a new one starts; null for a goal between two days. */
export function nextSpanStart(goal: Pick<LifeGoal, 'span'>, today: string): string | null {
  if (goal.span === 'dates') return null;
  return periodBounds(goal.span, shiftPeriod(goal.span, periodOfDay(goal.span, today))).first;
}
