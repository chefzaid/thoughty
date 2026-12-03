import type { LifeMetric, LifeMetricDraft, LifeSubArea } from '../../services/api';

/** The API's limits on a metric's fields. */
export const METRIC_NAME_MAX_LENGTH = 80;
export const METRIC_HELP_MAX_LENGTH = 500;
export const METRIC_UNIT_MAX_LENGTH = 20;
export const METRIC_LABEL_MAX_LENGTH = 40;
export const MAX_SCALE_SPAN = 100;
/** A scale with up to this many values offers a label field for each one. */
export const MAX_LABELLED_VALUES = 11;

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
  minValue: string;
  maxValue: string;
  unit: string;
  /** Each rating value's label, by value. */
  labels: Record<string, string>;
}

/** A field the writer must fix, with the translation key of why. */
export interface MetricProblem {
  readonly field: 'name' | 'scale' | 'range';
  readonly key: string;
}

const text = (value: number | null) => (value === null ? '' : String(value));

/** The fields of a metric being edited, or a new rating from 1 to 5. */
export function metricFields(metric: LifeMetric | undefined, subAreas: readonly LifeSubArea[]): MetricFields {
  const rating = !metric || metric.type === 'rating';
  const known = subAreas.some((subArea) => subArea.id === metric?.subAreaId);
  return {
    name: metric?.name ?? '',
    type: metric?.type ?? 'rating',
    frequency: metric?.frequency ?? 'month',
    subAreaId: known && metric?.subAreaId ? String(metric.subAreaId) : '',
    direction: metric?.direction ?? 'higher',
    helpText: metric?.helpText ?? '',
    scaleMin: rating ? text(metric?.minValue ?? 1) : '1',
    scaleMax: rating ? text(metric?.maxValue ?? 5) : '5',
    minValue: rating ? '' : text(metric?.minValue ?? null),
    maxValue: rating ? '' : text(metric?.maxValue ?? null),
    unit: metric?.unit ?? '',
    labels: Object.fromEntries((metric?.labels ?? []).map((label) => [String(label.value), label.label])),
  };
}

/** A typed number, with a comma read as the decimal mark; NaN when it is none, null when empty. */
function numberOf(value: string): number | null {
  const trimmed = value.trim().replace(',', '.');
  if (!trimmed) return null;
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** The values of a rating's scale, from its lowest to its highest; empty while the scale is not valid. */
export function scaleValues(fields: Pick<MetricFields, 'scaleMin' | 'scaleMax'>): number[] {
  const [min, max] = [numberOf(fields.scaleMin), numberOf(fields.scaleMax)];
  if (min === null || max === null || !Number.isInteger(min) || !Number.isInteger(max) || min >= max || max - min > MAX_SCALE_SPAN) return [];
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

/** The first field the writer must fix, or the draft the API takes. */
export function metricDraft(fields: MetricFields): { problem: MetricProblem } | { draft: LifeMetricDraft } {
  const name = fields.name.trim();
  if (!name) return { problem: { field: 'name', key: 'lifeMetricNameRequired' } };
  const common = {
    name,
    type: fields.type,
    frequency: fields.frequency,
    subAreaId: fields.subAreaId ? Number(fields.subAreaId) : null,
    direction: fields.direction,
    helpText: fields.helpText.trim() || null,
  };
  if (fields.type === 'rating') {
    const values = scaleValues(fields);
    if (values.length === 0) return { problem: { field: 'scale', key: 'lifeMetricScaleInvalid' } };
    const labels = values
      .map((value) => ({ value, label: (fields.labels[String(value)] ?? '').trim() }))
      .filter((label) => label.label);
    return { draft: { ...common, minValue: values[0], maxValue: values.at(-1), unit: null, labels } };
  }
  const [minValue, maxValue] = [numberOf(fields.minValue), numberOf(fields.maxValue)];
  if (Number.isNaN(minValue) || Number.isNaN(maxValue) || (minValue !== null && maxValue !== null && minValue > maxValue)) {
    return { problem: { field: 'range', key: 'lifeMetricRangeInvalid' } };
  }
  return { draft: { ...common, minValue, maxValue, unit: fields.unit.trim() || null, labels: [] } };
}
