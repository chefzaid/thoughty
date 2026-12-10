import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeMetric, LifeMetricFrequency, LifeMetricLabel, LifeMetricRollup, LifeMetricType } from '@/database/entities';
import {
  DEFAULT_DURATION_UNIT,
  DEFAULT_RATING_SCALE,
  LIFE_CHOICE_OPTIONS,
  LIFE_DURATION_UNITS,
  LIFE_FIXED_SCALES,
  MAX_RATING_SCALE_SPAN,
  type CreateLifeMetricDto,
  type UpdateLifeMetricDto,
} from './dto';

/** What decides how a metric's values are read: its type and range, with a unit and a rating's words or a choice's options. */
export interface LifeMetricDefinition {
  type: LifeMetricType;
  minValue: number | null;
  maxValue: number | null;
  unit: string | null;
  labels: LifeMetricLabel[];
  /** A rating's step when it is not 1 (0.5 for halves); null or left out for whole steps. */
  step?: number | null;
}

type DefinitionChanges = Pick<UpdateLifeMetricDto, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels' | 'step'>;

const scaleInvalid = (message: string) => apiError(BadRequestException, 'LIFE_METRIC_SCALE_INVALID', message);

/** Whether a metric of this type keeps its values in `number_value`: every type but a choice and a text. */
export const holdsNumbers = (type: LifeMetricType): boolean => type !== 'choice' && type !== 'text';

/** A stored bound (`pg` reads `NUMERIC` as text) as a number. */
export function numberOf(stored: string | null): number | null {
  return stored === null ? null : Number(stored);
}

/** The definition a metric has now. */
export function definitionOf(metric: Pick<LifeMetric, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels'> & Partial<Pick<LifeMetric, 'step'>>): LifeMetricDefinition {
  return {
    type: metric.type,
    minValue: numberOf(metric.minValue),
    maxValue: numberOf(metric.maxValue),
    unit: metric.unit,
    labels: metric.labels ?? [],
    // A rating's step only when it has one, whole steps being the rule
    ...(metric.step ? { step: Number(metric.step) } : {}),
  };
}

/**
 * The definition a new metric gets, or an existing one (`current`) after `changes`, checked (`400
 * LIFE_METRIC_SCALE_INVALID`):
 * - a rating has a whole scale of 1 to 100 steps (1 to 5 unless given), words only for its values, one each, and no unit;
 * - a number has an optional range, no words, and an optional unit;
 * - a duration counts in a unit of time (hours unless given), with an optional range from zero up;
 * - yes or no, how often and a trend have their fixed scale, and a text has none: none of them takes a range, a unit or words;
 * - a choice has 2 to 20 options, each a word with its own whole key from 1;
 * - a counter counts whole entries from zero, with no range, unit or words;
 * - the journal's mood goes from 1 to 5, with words for its values and no unit;
 * - a formula is calculated (ADR 0031), and a log metric adds up its log's items: an optional unit, and no range or words.
 * A metric that changes type starts from that type's defaults for what the change does not give.
 */
export function resolveDefinition(
  current: LifeMetricDefinition | null,
  changes: CreateLifeMetricDto | DefinitionChanges,
): LifeMetricDefinition {
  const type = changes.type ?? current?.type ?? 'rating';
  const base = current && current.type === type ? current : null;
  const pick = <T>(given: T | undefined, kept: T, fallback: T): T => (given !== undefined ? given : base ? kept : fallback);
  const minValue = pick(changes.minValue, base?.minValue ?? null, null);
  const maxValue = pick(changes.maxValue, base?.maxValue ?? null, null);
  const labels = pick(changes.labels, base?.labels ?? [], []);
  const unit = pick(changes.unit, base?.unit ?? null, null);

  switch (type) {
    case 'rating':
      return ratingDefinition(
        pick(changes.minValue, base?.minValue ?? null, DEFAULT_RATING_SCALE.min),
        pick(changes.maxValue, base?.maxValue ?? null, DEFAULT_RATING_SCALE.max),
        labels,
        pick(changes.step, base?.step ?? null, null),
      );
    case 'number':
    case 'duration': {
      if (minValue !== null && maxValue !== null && minValue > maxValue) throw scaleInvalid('The lowest value cannot be above the highest');
      if (labels.length > 0) throw scaleInvalid('Only a rating has words for its values, and a choice options');
      if (type === 'number') return { type, minValue, maxValue, unit: changes.unit !== undefined ? changes.unit : (current?.unit ?? null), labels: [] };
      if ((minValue ?? 0) < 0) throw scaleInvalid('A duration cannot be below zero');
      const durationUnit = unit ?? DEFAULT_DURATION_UNIT;
      if (!(LIFE_DURATION_UNITS as readonly string[]).includes(durationUnit)) {
        throw scaleInvalid(`A duration counts in ${LIFE_DURATION_UNITS.join(', ')}`);
      }
      return { type, minValue, maxValue, unit: durationUnit, labels: [] };
    }
    case 'counter':
      // A count of entries: whole and from zero, with no other range, unit or words
      assertNoRange(changes, { min: 0, max: Number.NaN }, 'A counter counts from zero, with no range or unit');
      if ((changes.labels?.length ?? 0) > 0) throw scaleInvalid('Only a rating has words for its values, and a choice options');
      return { type, minValue: 0, maxValue: null, unit: null, labels: [] };
    case 'formula':
    case 'log':
      if (minValue !== null || maxValue !== null) throw scaleInvalid('A formula or a log metric is calculated, with no range');
      if (labels.length > 0) throw scaleInvalid('Only a rating has words for its values, and a choice options');
      return { type, minValue: null, maxValue: null, unit, labels: [] };
    case 'mood':
      // The journal's mood: Very low (1) to Very good (5), with those words in the writer's language as its labels
      assertNoRange(changes, LIFE_FIXED_SCALES.mood, 'The journal’s mood goes from 1 to 5, with no unit');
      return { type, minValue: LIFE_FIXED_SCALES.mood.min, maxValue: LIFE_FIXED_SCALES.mood.max, unit: null, labels: checkLabels(labels, 1, 5) };
    case 'choice':
      assertNoRange(changes, null, 'A choice has options, not a range or a unit');
      return { type, minValue: null, maxValue: null, unit: null, labels: checkOptions(labels) };
    default: {
      const fixed = type === 'boolean' || type === 'frequency' || type === 'trend' ? LIFE_FIXED_SCALES[type] : null;
      assertNoRange(changes, fixed, 'This type has a fixed scale or none');
      if ((changes.labels?.length ?? 0) > 0) throw scaleInvalid('Only a rating has words for its values, and a choice options');
      return { type, minValue: fixed?.min ?? null, maxValue: fixed?.max ?? null, unit: null, labels: [] };
    }
  }
}

/** How many steps of `step` go from `low` to `value`: a whole number when the value is on the scale. */
const stepsTo = (low: number, value: number, step: number) => Number(((value - low) / step).toFixed(6));

/**
 * A rating's whole scale, its step and its words, checked as a rating metric's are (a scale preset's too, without a
 * step): whole lowest and highest values, at most 100 steps between them, the step (1 unless given) going from one to
 * the other, and words only for the scale's values.
 */
export function ratingDefinition(minValue: number | null, maxValue: number | null, labels: LifeMetricLabel[], step: number | null = null): LifeMetricDefinition {
  if (minValue === null || maxValue === null || !Number.isInteger(minValue) || !Number.isInteger(maxValue)) {
    throw scaleInvalid('A rating’s scale needs whole numbers for its lowest and highest values');
  }
  const gap = step === null || step === 1 ? 1 : step;
  const steps = stepsTo(minValue, maxValue, gap);
  if (!(gap > 0) || minValue >= maxValue || !Number.isInteger(steps) || steps > MAX_RATING_SCALE_SPAN) {
    throw scaleInvalid(`A rating’s scale goes up from its lowest value to its highest in ${MAX_RATING_SCALE_SPAN} steps at most`);
  }
  const off = labels.find((label) => !Number.isInteger(stepsTo(minValue, label.value, gap)));
  if (off) throw scaleInvalid('A rating has words only for the values of its scale');
  return { type: 'rating', minValue, maxValue, unit: null, labels: checkLabels(labels, minValue, maxValue), ...(gap === 1 ? {} : { step: gap }) };
}

/** A type with a fixed scale or none refuses another range, and any unit; its own scale, or none, may be given back. */
function assertNoRange(changes: CreateLifeMetricDto | DefinitionChanges, fixed: { min: number; max: number } | null, message: string): void {
  const other = (given: number | string | null | undefined, own: number | undefined) => given !== undefined && given !== null && given !== own;
  if (other(changes.minValue, fixed?.min) || other(changes.maxValue, fixed?.max) || other(changes.unit, undefined)) {
    throw scaleInvalid(message);
  }
}

function checkLabels(labels: LifeMetricLabel[], minValue: number, maxValue: number): LifeMetricLabel[] {
  const seen = new Set<number>();
  for (const { value } of labels) {
    if (value < minValue || value > maxValue || seen.has(value)) {
      throw scaleInvalid('Each word goes with one value of the scale');
    }
    seen.add(value);
  }
  return [...labels].map(({ value, label }) => ({ value, label })).sort((left, right) => left.value - right.value);
}

/** A choice's options, in the order given: 2 to 20, each with its own key from 1 and its own word, ignoring case. */
function checkOptions(options: LifeMetricLabel[]): LifeMetricLabel[] {
  if (options.length < LIFE_CHOICE_OPTIONS.min || options.length > LIFE_CHOICE_OPTIONS.max) {
    throw scaleInvalid(`A choice offers ${LIFE_CHOICE_OPTIONS.min} to ${LIFE_CHOICE_OPTIONS.max} options`);
  }
  const keys = new Set(options.map((option) => option.value));
  const words = new Set(options.map((option) => option.label.toLocaleLowerCase()));
  if (keys.size !== options.length || words.size !== options.length || options.some((option) => option.value < 1)) {
    throw scaleInvalid('Each option has its own word and its own key, a whole number from 1');
  }
  return options.map(({ value, label }) => ({ value, label }));
}

/**
 * Whether a value is one the metric takes, up to 6 decimals: a whole value on a rating's or a fixed scale, within a
 * number's or a duration's range, or one of a choice's option keys; a log metric any number, for a period its log does
 * not feed. A text metric takes no number, and a formula none typed (it is calculated).
 */
export function valueFits(definition: Pick<LifeMetricDefinition, 'type' | 'minValue' | 'maxValue' | 'labels' | 'step'>, value: number): boolean {
  if (!Number.isFinite(value) || Number(value.toFixed(6)) !== value) return false;
  switch (definition.type) {
    case 'text':
    case 'formula':
      return false;
    case 'choice':
      return definition.labels.some((option) => option.value === value);
    case 'number':
    case 'duration':
    case 'log':
      break;
    case 'rating':
      // On the scale: a whole number of steps from its lowest value
      if (!Number.isInteger(stepsTo(definition.minValue ?? 1, value, definition.step ?? 1))) return false;
      break;
    default:
      if (!Number.isInteger(value)) return false;
  }
  if (definition.type === 'duration' && value < 0) return false;
  if (definition.minValue !== null && value < definition.minValue) return false;
  return definition.maxValue === null || value <= definition.maxValue;
}

/**
 * The roll-up a metric of `type` tracked `frequency` gets once `given` (undefined to keep `current`) applies: only a
 * daily or weekly metric holding numbers rolls up into months and years (`400 LIFE_METRIC_SCALE_INVALID` for another
 * given one); a metric that stops being one lets its roll-up go.
 */
export function resolveRollup(
  type: LifeMetricType,
  frequency: LifeMetricFrequency,
  given: LifeMetricRollup | null | undefined,
  current: LifeMetricRollup | null,
): LifeMetricRollup | null {
  const rollsUp = (frequency === 'day' || frequency === 'week') && holdsNumbers(type);
  if (!rollsUp) {
    if (given !== undefined && given !== null) throw scaleInvalid('Only a daily or weekly metric holding numbers rolls up');
    return null;
  }
  return given === undefined ? current : given;
}
