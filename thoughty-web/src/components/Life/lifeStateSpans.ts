import type { LifeEra, LifeMetric } from '../../services/api';
import { periodBounds } from './lifeDates';
import { periodOfDay, periodsFrom } from './lifeSequence';

/**
 * State spans (ADR 0029 › Life timeline, events and state spans): life eras that name a state, such as In a
 * relationship or Employed, in one of the writer's areas or none. Formulas measure the share of a period spent in a state
 * with `share("…")`, and an area's charts show its spans as bands. Pure functions over the eras the API answers.
 */
export interface LifeStateSpan {
  readonly id: number;
  readonly name: string;
  readonly state: string;
  readonly areaId: number | null;
  readonly start: string;
  /** The last day; null while it is still going on. */
  readonly end: string | null;
  readonly color: string | null;
}

const DAY_MS = 86_400_000;
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

/** Two states are the same whatever their case and the spaces around them, as formulas name them. */
export const sameState = (left: string, right: string): boolean => left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase();

/** The eras that are state spans. */
export function stateSpansOf(eras: readonly LifeEra[]): LifeStateSpan[] {
  return eras.flatMap((era) => (era.state
    ? [{ id: era.id, name: era.name, state: era.state, areaId: era.areaId ?? null, start: era.startDate, end: era.endDate, color: era.color }]
    : []));
}

/** The states the writer's spans name, each once (the first spelling), in the order of their first span. */
export function statesOf(spans: readonly LifeStateSpan[]): string[] {
  const states: string[] = [];
  for (const span of spans) if (!states.some((state) => sameState(state, span.state))) states.push(span.state);
  return states;
}

/**
 * The share (0 to 1) of the days from `first` to `last` spent in `state`, counting only the days up to `today`, so the
 * current period is measured as far as it has gone; spans that overlap count each day once. None for a period that has
 * not begun.
 */
export function shareInState(spans: readonly LifeStateSpan[], state: string, first: string, last: string, today: string): number | null {
  const end = last < today ? last : today;
  if (end < first) return null;
  const from = dayNumber(first);
  const to = dayNumber(end);
  const covered = spans
    .filter((span) => sameState(span.state, state))
    .map((span) => [Math.max(from, dayNumber(span.start)), Math.min(to, dayNumber(span.end ?? today))] as const)
    .filter(([start, stop]) => start <= stop)
    .sort(([left], [right]) => left - right);
  let days = 0;
  let reached = from - 1;
  for (const [start, stop] of covered) {
    if (stop <= reached) continue;
    days += stop - Math.max(start, reached + 1) + 1;
    reached = stop;
  }
  return days / (to - from + 1);
}

/** The periods of the frequency that some span in `state` touches, up to `current` (the period holding the writer's day). */
export function statePeriods(spans: readonly LifeStateSpan[], state: string, frequency: LifeMetric['frequency'], current: string): string[] {
  const periods = new Set<string>();
  for (const span of spans) {
    if (!sameState(span.state, state)) continue;
    const first = periodOfDay(frequency, span.start);
    const last = span.end === null ? current : periodOfDay(frequency, span.end);
    periodsFrom(frequency, first, last < current ? last : current).forEach((period) => periods.add(period));
  }
  return [...periods];
}

/** The share of a period of the frequency spent in `state`, on the writer's day `today`. */
export function periodShare(spans: readonly LifeStateSpan[], state: string, frequency: LifeMetric['frequency'], period: string, today: string): number | null {
  const { first, last } = periodBounds(frequency, period);
  return shareInState(spans, state, first, last, today);
}
