import { holdsNumbers, valueFits, type LifeMetricDefinition } from './life-metric-definition';

/** A period's value as sent: a number or an option's key, a text metric's words, not applicable, or none of them. */
export interface LifeValueGiven {
  value?: number | null;
  text?: string | null;
  notApplicable?: boolean;
  /** A marker beside it, typed after `|` (ADR 0029 › Markers typed in a cell). */
  marker?: string | null;
  /** Share of the period covered when partial (0.01..1; 1 or null means full period). */
  coverage?: number | null;
}

/** A value as `life_metric_values` keeps it, in its typed columns (ADR 0029 › Values). */
export interface LifeValueColumns {
  numberValue: string | null;
  choiceValue: number | null;
  textValue: string | null;
  notApplicable: boolean;
  marker: string | null;
  coverage: string | null;
}

function normalizeCoverage(raw: number | null | undefined): string | null | 'INVALID' {
  if (raw === null || raw === undefined) return null;
  if (!Number.isFinite(raw) || raw <= 0 || raw > 1) return 'INVALID';
  const rounded = Math.round(raw * 10000) / 10000;
  if (rounded <= 0) return 'INVALID';
  return rounded >= 1 ? null : String(rounded);
}

/**
 * The columns of a value the metric takes; `null` when none is given (no data); or why it is refused: more than one of a
 * value, a text and not applicable, or a marker or partial coverage beside none of them (or coverage on not applicable)
 * (`VALIDATION_FAILED`), a number for a text metric or words for another, or a number off its scale or range
 * (`LIFE_VALUE_OUT_OF_RANGE`). A text metric takes words, every other type a number (a choice its option's key).
 */
export function valueColumns(
  definition: LifeMetricDefinition,
  given: LifeValueGiven,
): LifeValueColumns | null | 'VALIDATION_FAILED' | 'LIFE_VALUE_OUT_OF_RANGE' {
  const notApplicable = given.notApplicable === true;
  const value = given.value ?? null;
  const text = given.text ?? null;
  const hasMarker = given.marker !== null && given.marker !== undefined;
  const hasCoverage = given.coverage !== null && given.coverage !== undefined;
  const count = [value, text, notApplicable || null].filter((one) => one !== null).length;
  if (count === 0) return !hasMarker && !hasCoverage ? null : 'VALIDATION_FAILED';
  if (count > 1) return 'VALIDATION_FAILED';
  if (notApplicable && hasCoverage) return 'VALIDATION_FAILED';
  const coverage = normalizeCoverage(given.coverage);
  if (coverage === 'INVALID') return 'VALIDATION_FAILED';
  const wrongKind = definition.type === 'text' ? value !== null : text !== null;
  if (wrongKind || (value !== null && !valueFits(definition, value))) return 'LIFE_VALUE_OUT_OF_RANGE';
  return {
    numberValue: value !== null && holdsNumbers(definition.type) ? String(value) : null,
    choiceValue: value !== null && definition.type === 'choice' ? value : null,
    textValue: text,
    notApplicable,
    marker: given.marker ?? null,
    coverage,
  };
}
