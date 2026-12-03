import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeMetric, LifeMetricLabel, LifeMetricType } from '@/database/entities';
import { DEFAULT_RATING_SCALE, MAX_RATING_SCALE_SPAN, type CreateLifeMetricDto, type UpdateLifeMetricDto } from './dto';

/** What decides how a metric's values are read: its type and range, with a number's unit and a rating's words. */
export interface LifeMetricDefinition {
  type: LifeMetricType;
  minValue: number | null;
  maxValue: number | null;
  unit: string | null;
  labels: LifeMetricLabel[];
}

type DefinitionChanges = Pick<UpdateLifeMetricDto, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels'>;

const scaleInvalid = (message: string) => apiError(BadRequestException, 'LIFE_METRIC_SCALE_INVALID', message);

/** A stored bound (`pg` reads `NUMERIC` as text) as a number. */
export function numberOf(stored: string | null): number | null {
  return stored === null ? null : Number(stored);
}

/** The definition a metric has now. */
export function definitionOf(metric: Pick<LifeMetric, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels'>): LifeMetricDefinition {
  return {
    type: metric.type,
    minValue: numberOf(metric.minValue),
    maxValue: numberOf(metric.maxValue),
    unit: metric.unit,
    labels: metric.labels ?? [],
  };
}

/**
 * The definition a new metric gets, or an existing one (`current`) after `changes`, checked (`400
 * LIFE_METRIC_SCALE_INVALID`): a rating has a whole scale of 1 to 100 steps (1 to 5 unless given) and words only for
 * its values, one each, and no unit; a number has an optional range, no words, and an optional unit. A metric that
 * changes type starts from that type's defaults for what the change does not give.
 */
export function resolveDefinition(
  current: LifeMetricDefinition | null,
  changes: CreateLifeMetricDto | DefinitionChanges,
): LifeMetricDefinition {
  const type = changes.type ?? current?.type ?? 'rating';
  const base = current && current.type === type ? current : null;
  const pick = <T>(given: T | undefined, kept: T, fallback: T): T => (given !== undefined ? given : base ? kept : fallback);

  if (type === 'rating') {
    const minValue = pick(changes.minValue, base?.minValue ?? null, DEFAULT_RATING_SCALE.min);
    const maxValue = pick(changes.maxValue, base?.maxValue ?? null, DEFAULT_RATING_SCALE.max);
    if (minValue === null || maxValue === null || !Number.isInteger(minValue) || !Number.isInteger(maxValue)) {
      throw scaleInvalid('A rating’s scale needs whole numbers for its lowest and highest values');
    }
    if (minValue >= maxValue || maxValue - minValue > MAX_RATING_SCALE_SPAN) {
      throw scaleInvalid(`A rating’s scale goes up from its lowest value, by ${MAX_RATING_SCALE_SPAN} at most`);
    }
    const labels = checkLabels(pick(changes.labels, base?.labels ?? [], []), minValue, maxValue);
    return { type, minValue, maxValue, unit: null, labels };
  }

  const minValue = pick(changes.minValue, base?.minValue ?? null, null);
  const maxValue = pick(changes.maxValue, base?.maxValue ?? null, null);
  if (minValue !== null && maxValue !== null && minValue > maxValue) {
    throw scaleInvalid('A number’s lowest value cannot be above its highest');
  }
  if ((changes.labels?.length ?? 0) > 0) {
    throw scaleInvalid('Only a rating has words for its values');
  }
  const unit = changes.unit !== undefined ? changes.unit : (current?.unit ?? null);
  return { type, minValue, maxValue, unit, labels: [] };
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

/** Whether a value is one the metric takes: on a rating's scale and whole, or within a number's range, up to 6 decimals. */
export function valueFits(definition: Pick<LifeMetricDefinition, 'type' | 'minValue' | 'maxValue'>, value: number): boolean {
  if (!Number.isFinite(value) || Number(value.toFixed(6)) !== value) return false;
  if (definition.type === 'rating' && !Number.isInteger(value)) return false;
  if (definition.minValue !== null && value < definition.minValue) return false;
  return definition.maxValue === null || value <= definition.maxValue;
}
