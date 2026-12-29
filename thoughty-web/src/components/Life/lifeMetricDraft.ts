import type { LifeMetric, LifeMetricDraft, LifeScale, LifeSubArea } from '../../services/api';
import { parseAreaTags } from './lifeCheckIn';
import { formulaForDisplay } from './lifeFormula';
import { readFormula } from './lifeFormulaCheck';
import { datesDraft, datesFields, type DatesFields } from './lifeDates';
import { canRollUp } from './lifeRollups';
import { canBePlanned } from './lifeWeekPlan';

/** The API's limits on a metric's fields. */
export const METRIC_NAME_MAX_LENGTH = 80;
export const METRIC_HELP_MAX_LENGTH = 500;
export const METRIC_UNIT_MAX_LENGTH = 20;
export const METRIC_LABEL_MAX_LENGTH = 40;
export const MAX_SCALE_SPAN = 100;
/** A scale with up to this many values offers a label field for each one. */
export const MAX_LABELLED_VALUES = 11;
/** How many options a choice offers. */
export const CHOICE_OPTIONS = { min: 2, max: 20 } as const;
/** How many tags, people and groups of people a counter counts the entries of, at most. */
export const COUNTER_LIMITS = { tags: 10, people: 20, groups: 5 } as const;
/** The units of time a duration counts in, as the API names them; hours unless the writer chooses another. */
export const DURATION_UNITS = ['minutes', 'hours', 'days', 'weeks', 'months', 'years'] as const;

/** A choice's option as edited: its key once saved (null for a new one), and its word. */
export interface OptionField {
  readonly key: number | null;
  readonly label: string;
}

/** The metric form's fields, as typed: numbers stay text until saved. */
export interface MetricFields {
  name: string;
  type: LifeMetric['type'];
  frequency: LifeMetric['frequency'];
  subAreaId: string;
  direction: LifeMetric['direction'];
  helpText: string;
  scaleMin: string;
  scaleMax: string;
  /** A rating's step: 1 for whole steps, 0.5 for halves. */
  scaleStep: string;
  minValue: string;
  maxValue: string;
  unit: string;
  durationUnit: string;
  /** Each rating value's label, by value. */
  labels: Record<string, string>;
  /** A choice's options, in their order. */
  options: OptionField[];
  /** A rating's scale preset, by id; empty for a scale of its own. */
  scaleId: string;
  /** When it is tracked. */
  dates: DatesFields;
  /** Whether the periodic check-in asks for it. */
  checkIn: boolean;
  /** A counter's tags, as typed (separated by commas). */
  counterTags: string;
  /** A counter's people, by id. */
  counterPersonIds: number[];
  /** A counter's groups of people, as typed (separated by commas). */
  counterGroups: string;
  /** A formula as the editor shows it, the metrics it reads by name in brackets. */
  formula: string;
  /** A daily or weekly metric's roll-up into months and years; empty for none. */
  rollup: string;
  /** A log metric's log, summed field and optional category filter, by id; empty for none. */
  logId: string;
  logFieldId: string;
  logFilterFieldId: string;
  logFilterValue: string;
  /** The value each period aims for, as typed (slice 12); empty for none. */
  target: string;
  /** Whether a daily or weekly yes or no is a habit. */
  habit: boolean;
  /** The days of the week its typical week plans it on (ISO: 1 for Monday). */
  plannedDays: number[];
  /** How much it counts in its area's score (slice 13), from 0 to 10. */
  scoreWeight: number;
}

/** A field the writer must fix, with the translation key of why (and its parameters). */
export interface MetricProblem {
  readonly field: 'name' | 'scale' | 'range' | 'options' | 'dates' | 'counter' | 'formula' | 'log' | 'target';
  readonly key: string;
  readonly params?: Record<string, string | number>;
}

/** What a formula reads among: the area's metrics, and the metric being edited (none for a new one). */
export interface FormulaContext {
  readonly metrics: readonly LifeMetric[];
  readonly self: number | null;
}

const text = (value: number | null) => (value === null ? '' : String(value));
/** Types whose values have no better way: the form does not ask which way is better. */
export const hasDirection = (type: LifeMetric['type']): boolean => type !== 'choice' && type !== 'text';
/** A metric holding numbers other than yes or no, with a better way, aims for a target. */
export const canHaveTarget = (fields: Pick<MetricFields, 'type' | 'direction'>): boolean =>
  !['boolean', 'choice', 'text'].includes(fields.type) && fields.direction !== 'neutral';
/** A yes or no tracked daily or weekly can be a habit. */
export const canBeHabit = (fields: Pick<MetricFields, 'type' | 'frequency'>): boolean =>
  fields.type === 'boolean' && (fields.frequency === 'day' || fields.frequency === 'week');
/**
 * A metric on a scale with a better way has a score that counts in its area's (slice 13): a rating, yes or no, how
 * often or a trend, or a number or a duration with both ends of its range.
 */
export const canBeScored = (fields: Pick<MetricFields, 'type' | 'direction' | 'minValue' | 'maxValue'>): boolean =>
  fields.direction !== 'neutral' && (['rating', 'boolean', 'frequency', 'trend'].includes(fields.type)
    || (hasRange(fields.type) && fields.minValue.trim() !== '' && fields.maxValue.trim() !== ''));
/** Types with a range the writer may set. */
export const hasRange = (type: LifeMetric['type']): boolean => type === 'number' || type === 'duration';

/** The fields of a metric being edited (its formula with the names of the area's `metrics`), or a new rating from 1 to 5. */
export function metricFields(metric: LifeMetric | undefined, subAreas: readonly LifeSubArea[], metrics: readonly LifeMetric[] = []): MetricFields {
  const type = metric?.type ?? 'rating';
  const rating = type === 'rating';
  const known = subAreas.some((subArea) => subArea.id === metric?.subAreaId);
  return {
    name: metric?.name ?? '',
    type,
    frequency: metric?.frequency ?? 'month',
    subAreaId: known && metric?.subAreaId ? String(metric.subAreaId) : '',
    direction: metric?.direction ?? 'higher',
    helpText: metric?.helpText ?? '',
    scaleMin: rating ? text(metric?.minValue ?? 1) : '1',
    scaleMax: rating ? text(metric?.maxValue ?? 5) : '5',
    scaleStep: rating ? text(metric?.step ?? 1) : '1',
    minValue: hasRange(type) ? text(metric?.minValue ?? null) : '',
    maxValue: hasRange(type) ? text(metric?.maxValue ?? null) : '',
    unit: type === 'number' || type === 'formula' || type === 'log' ? metric?.unit ?? '' : '',
    durationUnit: type === 'duration' && metric?.unit ? metric.unit : 'hours',
    labels: rating ? Object.fromEntries((metric?.labels ?? []).map((label) => [String(label.value), label.label])) : {},
    options: type === 'choice' ? (metric?.labels ?? []).map((option) => ({ key: option.value, label: option.label })) : [{ key: null, label: '' }, { key: null, label: '' }],
    scaleId: rating && metric?.scaleId ? String(metric.scaleId) : '',
    dates: datesFields(metric),
    checkIn: metric?.checkIn ?? true,
    counterTags: (metric?.counterTags ?? []).join(', '),
    counterPersonIds: metric?.counterPersonIds ?? [],
    counterGroups: (metric?.counterGroups ?? []).join(', '),
    formula: metric?.formula ? formulaForDisplay(metric.formula, metrics) : '',
    rollup: metric?.rollup ?? '',
    logId: metric?.logId ? String(metric.logId) : '',
    logFieldId: metric?.logFieldId ? String(metric.logFieldId) : '',
    logFilterFieldId: metric?.logFilterFieldId ? String(metric.logFilterFieldId) : '',
    logFilterValue: metric?.logFilterValue !== null && metric?.logFilterValue !== undefined ? String(metric.logFilterValue) : '',
    target: text(metric?.target ?? null),
    habit: metric?.habit ?? false,
    plannedDays: metric?.plannedDays ?? [],
    scoreWeight: metric?.scoreWeight ?? 1,
  };
}

/**
 * A counter's sources as the API takes them: its tags and groups as typed (each once, without a leading `#`), and its
 * people. Null when it counts nothing, or more than the API takes of any.
 */
export function counterSources(fields: Pick<MetricFields, 'counterTags' | 'counterPersonIds' | 'counterGroups'>): Pick<LifeMetricDraft, 'counterTags' | 'counterPersonIds' | 'counterGroups'> | null {
  const counterTags = parseAreaTags(fields.counterTags);
  const counterGroups = parseAreaTags(fields.counterGroups);
  const counterPersonIds = [...new Set(fields.counterPersonIds)];
  if (counterTags.length + counterGroups.length + counterPersonIds.length === 0) return null;
  if (counterTags.length > COUNTER_LIMITS.tags || counterGroups.length > COUNTER_LIMITS.groups || counterPersonIds.length > COUNTER_LIMITS.people) return null;
  return { counterTags, counterPersonIds, counterGroups };
}

/** A typed number, with a comma read as the decimal mark; NaN when it is none, null when empty. */
function numberOf(value: string): number | null {
  const trimmed = value.trim().replace(',', '.');
  if (!trimmed) return null;
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** The values of a rating's scale, from its lowest to its highest; empty while the scale is not valid. */
export function scaleValues(fields: Pick<MetricFields, 'scaleMin' | 'scaleMax'> & Partial<Pick<MetricFields, 'scaleStep'>>): number[] {
  const [min, max] = [numberOf(fields.scaleMin), numberOf(fields.scaleMax)];
  const step = fields.scaleStep === undefined || fields.scaleStep.trim() === '' ? 1 : numberOf(fields.scaleStep);
  if (min === null || max === null || step === null || !(step > 0) || !Number.isInteger(min) || !Number.isInteger(max) || min >= max) return [];
  const steps = Number(((max - min) / step).toFixed(6));
  if (!Number.isInteger(steps) || steps > MAX_SCALE_SPAN) return [];
  return Array.from({ length: steps + 1 }, (_, index) => Number((min + index * step).toFixed(4)));
}

/**
 * A choice's options as the API takes them: each kept option with its key, so its recorded values follow a rename;
 * each new one with the next key after any the metric has had (`known`). Null when there are not 2 to 20 options with
 * a word each, every word its own.
 */
export function choiceOptions(options: readonly OptionField[], known: readonly number[]): LifeMetricDraft['labels'] | null {
  const filled = options.map((option) => ({ ...option, label: option.label.trim() })).filter((option) => option.label);
  const words = new Set(filled.map((option) => option.label.toLocaleLowerCase()));
  if (filled.length < CHOICE_OPTIONS.min || filled.length > CHOICE_OPTIONS.max || words.size !== filled.length) return null;
  let next = Math.max(0, ...known, ...filled.map((option) => option.key ?? 0));
  return filled.map((option) => ({ value: option.key ?? (next += 1), label: option.label }));
}

/** A range typed for a number or a duration: the bounds, or null when one is not a number or they are upside down. */
function rangeOf(fields: MetricFields): { minValue: number | null; maxValue: number | null } | null {
  const [minValue, maxValue] = [numberOf(fields.minValue), numberOf(fields.maxValue)];
  if (Number.isNaN(minValue) || Number.isNaN(maxValue) || (minValue !== null && maxValue !== null && minValue > maxValue)) return null;
  if (fields.type === 'duration' && [minValue, maxValue].some((bound) => bound !== null && bound < 0)) return null;
  return { minValue, maxValue };
}

/**
 * The first field the writer must fix, or the draft the API takes. `known` holds the option keys a choice has had;
 * `scales` the writer's presets, one of which a rating may follow (its scale and words then come from the preset); a
 * formula reads among `formula`'s metrics; the journal's mood takes `moodLabels`, the moods' words in the writer's language.
 */
export function metricDraft(
  fields: MetricFields,
  known: readonly number[] = [],
  scales: readonly LifeScale[] = [],
  formula: FormulaContext = { metrics: [], self: null },
  moodLabels: LifeMetricDraft['labels'] = [],
): { problem: MetricProblem } | { draft: LifeMetricDraft } {
  const name = fields.name.trim();
  if (!name) return { problem: { field: 'name', key: 'lifeMetricNameRequired' } };
  const dates = datesDraft(fields.dates);
  if ('problem' in dates) return { problem: { field: 'dates', key: dates.problem } };
  const plan = planDraft(fields);
  if ('problem' in plan) return plan;
  const common = {
    name,
    type: fields.type,
    frequency: fields.frequency,
    subAreaId: fields.subAreaId ? Number(fields.subAreaId) : null,
    direction: hasDirection(fields.type) ? fields.direction : 'neutral' as const,
    helpText: fields.helpText.trim() || null,
    scaleId: null,
    ...dates.dates,
    checkIn: fields.checkIn,
    // Only a daily or weekly metric holding numbers rolls up (none chosen sends none); the API lets another's go
    ...(canRollUp(fields) ? { rollup: (fields.rollup || null) as LifeMetricDraft['rollup'] } : {}),
    ...plan.plan,
  };
  const none = { minValue: null, maxValue: null, unit: null, labels: [] };
  const preset = fields.type === 'rating' ? scales.find((scale) => String(scale.id) === fields.scaleId) : undefined;
  if (preset) {
    return { draft: { ...common, scaleId: preset.id, minValue: preset.minValue, maxValue: preset.maxValue, unit: null, labels: preset.labels } };
  }
  switch (fields.type) {
    case 'rating': {
      const values = scaleValues(fields);
      if (values.length === 0) return { problem: { field: 'scale', key: 'lifeMetricScaleInvalid' } };
      // Words go with the whole values of the scale
      const labels = values
        .filter((value) => Number.isInteger(value))
        .map((value) => ({ value, label: (fields.labels[String(value)] ?? '').trim() }))
        .filter((label) => label.label);
      const step = values[1]! - values[0]!;
      return { draft: { ...common, minValue: values[0], maxValue: values.at(-1), step: Math.abs(step - 1) < 1e-9 ? null : Number(step.toFixed(4)), unit: null, labels } };
    }
    case 'number':
    case 'duration': {
      const range = rangeOf(fields);
      if (!range) return { problem: { field: 'range', key: 'lifeMetricRangeInvalid' } };
      const unit = fields.type === 'number' ? fields.unit.trim() || null : fields.durationUnit;
      return { draft: { ...common, ...range, unit, labels: [] } };
    }
    case 'choice': {
      const labels = choiceOptions(fields.options, known);
      return labels ? { draft: { ...common, ...none, labels } } : { problem: { field: 'options', key: 'lifeMetricOptionsInvalid' } };
    }
    case 'mood':
      // The journal's mood averages its entries' moods: the check-in never asks for it, and its words are the moods'
      return { draft: { ...common, minValue: 1, maxValue: 5, unit: null, labels: moodLabels, checkIn: false } };
    case 'counter': {
      // A counter counts itself: the check-in never asks for it
      const sources = counterSources(fields);
      return sources ? { draft: { ...common, ...none, ...sources, checkIn: false } } : { problem: { field: 'counter', key: 'lifeCounterSourcesInvalid' } };
    }
    case 'log': {
      // A log metric adds itself up: the check-in never asks for it
      if (!fields.logId) return { problem: { field: 'log', key: 'lifeLogFeedRequired' } };
      const hasFilter = fields.logFilterFieldId !== '' && fields.logFilterValue !== '';
      const feed = {
        logId: Number(fields.logId),
        logFieldId: fields.logFieldId ? Number(fields.logFieldId) : null,
        logFilterFieldId: hasFilter ? Number(fields.logFilterFieldId) : null,
        logFilterValue: hasFilter ? Number(fields.logFilterValue) : null,
      };
      return { draft: { ...common, ...none, unit: fields.unit.trim() || null, ...feed, checkIn: false } };
    }
    case 'formula': {
      // A formula is calculated: the check-in never asks for it
      const read = readFormula(fields.formula, formula.metrics, formula.self, fields.frequency);
      if ('problem' in read) return { problem: { field: 'formula', key: read.problem.key, params: { ...read.problem.params, at: (read.problem.at ?? -1) + 1 } } };
      return { draft: { ...common, ...none, unit: fields.unit.trim() || null, formula: read.formula.stored, checkIn: false } };
    }
    default:
      return { draft: { ...common, ...none } };
  }
}

/**
 * A metric's target, habit and planned days as the API takes them (slice 12): each only where the metric takes it, and
 * none otherwise, so a metric changed into another type lets them go. A target typed that is not a number is a problem.
 */
function planDraft(fields: MetricFields): { plan: Pick<LifeMetricDraft, 'target' | 'habit' | 'plannedDays' | 'scoreWeight'> } | { problem: MetricProblem } {
  const target = canHaveTarget(fields) ? numberOf(fields.target) : null;
  if (Number.isNaN(target)) return { problem: { field: 'target', key: 'lifeMetricTargetInvalid' } };
  return {
    plan: {
      target,
      habit: canBeHabit(fields) && fields.habit,
      plannedDays: canBePlanned(fields) ? [...new Set(fields.plannedDays)].sort((left, right) => left - right) : [],
      scoreWeight: fields.scoreWeight,
    },
  };
}
