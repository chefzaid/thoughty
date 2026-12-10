import type { components } from '../../src/generated/openapi';

type Schemas = components['schemas'];
type Metric = Omit<Schemas['LifeMetricResponseDto'], 'valueCount'>;
export type MetricDraft = Schemas['CreateLifeMetricDto'] & { archived?: boolean };
type Definition = Pick<Metric, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels'> & { step?: number | null };

const clean = (value: string | null | undefined) => (value?.trim() ? value.trim() : null);
const DURATION_UNITS = ['minutes', 'hours', 'days', 'weeks', 'months', 'years'];
const FIXED: Partial<Record<Metric['type'], [number, number]>> = { boolean: [0, 1], frequency: [0, 4], trend: [-2, 2] };

/**
 * The definition the API settles on (ADR 0029), as `life-metric-definition.ts` does: a rating has a whole scale (1 to
 * 5 by default) and no unit; a number an optional range and unit; a duration a unit of time (hours by default) and a
 * range from zero; yes or no, how often and a trend their fixed scale; a choice 2 to 20 options with keys from 1; a
 * text nothing; a counter counts from zero; a formula and a log metric an optional unit. Null for a definition the API refuses
 * (`LIFE_METRIC_SCALE_INVALID`).
 */
export function definitionOf(draft: Partial<MetricDraft>, base?: Definition): Definition | null {
  const type = draft.type ?? base?.type ?? 'rating';
  const keep = base?.type === type;
  const pick = <K extends 'minValue' | 'maxValue' | 'unit'>(key: K, fallback: Metric[K]) =>
    (draft[key] === undefined ? (keep ? base[key] : fallback) : draft[key]) as Metric[K];
  const labels = draft.labels ?? (keep ? base.labels : []);
  const [minValue, maxValue] = [pick('minValue', null), pick('maxValue', null)];
  const upsideDown = minValue !== null && maxValue !== null && minValue > maxValue;
  switch (type) {
    case 'rating': {
      const [low, high] = [pick('minValue', 1) ?? 1, pick('maxValue', 5) ?? 5];
      const given = draft.step === undefined ? (keep ? base.step ?? null : null) : draft.step;
      const step = given ?? 1;
      const steps = Number(((high - low) / step).toFixed(6));
      const valid = Number.isInteger(low) && Number.isInteger(high) && low < high && step > 0 && Number.isInteger(steps) && steps <= 100;
      const inScale = labels.filter((label) => label.value >= low && label.value <= high);
      return valid ? { type, minValue: low, maxValue: high, unit: null, labels: [...inScale].sort((a, b) => a.value - b.value), step: step === 1 ? null : step } : null;
    }
    case 'number':
      return labels.length > 0 || upsideDown ? null : { type, minValue, maxValue, unit: clean(pick('unit', null)), labels: [] };
    case 'formula':
    case 'log':
      return labels.length > 0 || minValue !== null || maxValue !== null ? null : { type, minValue: null, maxValue: null, unit: clean(pick('unit', null)), labels: [] };
    case 'duration': {
      const unit = pick('unit', null) ?? 'hours';
      const valid = labels.length === 0 && !upsideDown && (minValue ?? 0) >= 0 && DURATION_UNITS.includes(unit);
      return valid ? { type, minValue, maxValue, unit, labels: [] } : null;
    }
    case 'mood': {
      // The journal's mood: 1 to 5, its words the moods', no unit
      const other = (given: number | null | undefined, own: number) => given !== undefined && given !== null && given !== own;
      if (other(draft.minValue, 1) || other(draft.maxValue, 5) || clean(draft.unit)) return null;
      return { type, minValue: 1, maxValue: 5, unit: null, labels: labels.filter((label) => label.value >= 1 && label.value <= 5) };
    }
    case 'counter':
      // Whole entries from zero, with no other range, unit or words
      if (labels.length > 0 || (draft.minValue ?? 0) !== 0 || (draft.maxValue ?? null) !== null || clean(draft.unit)) return null;
      return { type, minValue: 0, maxValue: null, unit: null, labels: [] };
    case 'choice': {
      const words = new Set(labels.map((option) => option.label.toLowerCase()));
      const keys = new Set(labels.map((option) => option.value));
      const valid = labels.length >= 2 && labels.length <= 20 && words.size === labels.length && keys.size === labels.length && labels.every((option) => option.value >= 1);
      return valid ? { type, minValue: null, maxValue: null, unit: null, labels: labels.map(({ value, label }) => ({ value, label })) } : null;
    }
    default: {
      const [low, high] = FIXED[type] ?? [null, null];
      const other = (given: number | null | undefined, own: number | null) => given !== undefined && given !== null && given !== own;
      if (labels.length > 0 || other(draft.minValue, low) || other(draft.maxValue, high) || clean(draft.unit)) return null;
      return { type, minValue: low, maxValue: high, unit: null, labels: [] };
    }
  }
}

/** Whether a metric takes a number: within a number's or a duration's range, whole on the other scales, a choice's key. */
export function fits(metric: Pick<Metric, 'type' | 'minValue' | 'maxValue' | 'labels'> & { step?: number | null }, value: number): boolean {
  if (metric.type === 'text' || metric.type === 'formula') return false;
  if (metric.type === 'choice') return metric.labels.some((option) => option.value === value);
  if (metric.type === 'rating' && !Number.isInteger(Number(((value - (metric.minValue ?? 1)) / (metric.step ?? 1)).toFixed(6)))) return false;
  if (metric.type !== 'number' && metric.type !== 'duration' && metric.type !== 'log' && metric.type !== 'rating' && !Number.isInteger(value)) return false;
  if (metric.type === 'duration' && value < 0) return false;
  return (metric.minValue === null || value >= metric.minValue) && (metric.maxValue === null || value <= metric.maxValue);
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whether a period has the shape of the metric's frequency, as `periodStartOf` reads it: a week by its first day (a Monday, Saturday or Sunday). */
export function periodFits(frequency: Metric['frequency'], period: string): boolean {
  if (frequency === 'month') return /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
  if (frequency === 'quarter') return /^\d{4}-Q[1-4]$/.test(period);
  if (frequency === 'year') return /^\d{4}$/.test(period);
  const match = DATE.exec(period);
  if (!match) return false;
  const day = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const exists = day.toISOString().slice(0, 10) === period;
  return exists && (frequency === 'day' || [1, 6, 0].includes(day.getUTCDay()));
}

type Plan = Pick<Metric, 'target' | 'habit' | 'plannedDays'>;
type PlanSubject = Definition & Pick<Metric, 'frequency' | 'direction'>;

/**
 * A metric's target, habit and planned days (slice 12), as `life-metric-plan.ts` settles them: each given to a metric
 * that cannot take it is refused, each kept from before let go once the metric no longer takes it; a target is a value
 * the metric takes. The refusal's code otherwise.
 */
export function mockPlan(metric: PlanSubject, draft: Partial<MetricDraft>, current: Partial<Plan> | null): Plan | { status: number; code: string } {
  const numbers = metric.type !== 'choice' && metric.type !== 'text';
  const takesTarget = numbers && metric.type !== 'boolean' && metric.direction !== 'neutral';
  const takesHabit = metric.type === 'boolean' && (metric.frequency === 'day' || metric.frequency === 'week');
  const takesPlan = (metric.type === 'boolean' && metric.frequency === 'day') || (['number', 'counter', 'log', 'formula'].includes(metric.type) && metric.frequency !== 'day');
  let target = draft.target === undefined ? current?.target ?? null : draft.target;
  if (!takesTarget) {
    if (draft.target !== undefined && draft.target !== null) return { status: 400, code: 'LIFE_METRIC_TARGET_INVALID' };
    target = null;
  } else if (target !== null && metric.type !== 'formula' && !fits(metric, target)) {
    return { status: 400, code: 'LIFE_METRIC_TARGET_INVALID' };
  }
  const habit = draft.habit ?? current?.habit ?? false;
  if (habit && !takesHabit && draft.habit) return { status: 400, code: 'LIFE_METRIC_HABIT_INVALID' };
  const plannedDays = draft.plannedDays === undefined ? current?.plannedDays ?? [] : [...new Set(draft.plannedDays)].sort((a, b) => a - b);
  if (plannedDays.length > 0 && !takesPlan && draft.plannedDays !== undefined) return { status: 400, code: 'LIFE_METRIC_PLAN_INVALID' };
  return { target, habit: habit && takesHabit, plannedDays: takesPlan ? plannedDays : [] };
}
