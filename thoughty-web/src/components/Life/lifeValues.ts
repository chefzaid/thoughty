import type { LifeMetric, LifeValue } from '../../services/api';

/**
 * What a cell holds: a number (zero included, a choice's option key), a text metric's words, or not applicable, with an
 * optional partial-period coverage share (`@50%`) and marker typed after `|` beside it (ADR 0029). A period without one
 * has no data.
 */
export type LifeCellValue = Pick<LifeValue, 'value' | 'text' | 'notApplicable' | 'marker' | 'coverage'> & { readonly counted?: boolean };

/** What a cell's text says: no data (empty, `-` or `?`), not applicable, a number, or nothing the app can read. */
export type ParsedLifeValue =
  | { readonly kind: 'empty' }
  | { readonly kind: 'notApplicable' }
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'invalid' };

/** A value the metric refuses, as a translation key and its parameters. */
export interface LifeValueProblem {
  readonly key: string;
  readonly params?: Record<string, string | number>;
}

/** Typed for no data, in any language. */
export const NO_DATA_TEXT = new Set(['', '-', '?']);
/** Typed in any language, besides the reader's own short word for it. */
const NOT_APPLICABLE_TEXT = ['n/a', 'na'];
const NUMBER_TEXT = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;
export const MAX_DECIMALS = 6;
/** The API's bound on any number recorded. */
const NUMBER_LIMIT = 1e12;

/** Whether a cell's text says the period does not apply: `n/a`, `na`, or the reader's own short word. */
export function isNotApplicable(text: string, notApplicableWord: string): boolean {
  const trimmed = text.trim().toLowerCase();
  return NOT_APPLICABLE_TEXT.includes(trimmed) || trimmed === notApplicableWord.trim().toLowerCase();
}

/**
 * Reads a cell's text as the writer typed it. Decimals take a point or, as French and Spanish write them, a comma;
 * spaces (thousands groups) are ignored.
 */
export function parseLifeValue(text: string, notApplicableWord: string): ParsedLifeValue {
  const trimmed = text.trim().toLowerCase();
  if (NO_DATA_TEXT.has(trimmed)) return { kind: 'empty' };
  if (isNotApplicable(trimmed, notApplicableWord)) return { kind: 'notApplicable' };
  let compact = trimmed.replaceAll(/\s/g, '');
  if (compact.includes(',') && !compact.includes('.')) compact = compact.replace(',', '.');
  if (!NUMBER_TEXT.test(compact)) return { kind: 'invalid' };
  return { kind: 'number', value: Number(compact) };
}

function decimalsOf(value: number): number {
  const [, decimals = ''] = String(value).split('.');
  return String(value).includes('e') ? MAX_DECIMALS + 1 : decimals.length;
}

/**
 * Why the metric cannot hold this number, or null when it can: a rating takes a whole value of its scale; a number or
 * a duration one within its range (a duration none below zero); a counter a whole count from zero.
 */
export function checkLifeValue(metric: LifeMetric, value: number, format: (value: number) => string): LifeValueProblem | null {
  const { minValue: min, maxValue: max } = metric;
  if (!Number.isFinite(value) || Math.abs(value) > NUMBER_LIMIT) return { key: 'lifeValueTooLarge' };
  if (metric.type === 'rating' || metric.type === 'mood') {
    // The API gives every rating its scale, 1 to 5 unless the writer chose another, and the journal's mood 1 to 5
    const [low, high] = [min ?? 1, max ?? 5];
    const step = metric.type === 'rating' ? metric.step ?? 1 : 1;
    const onStep = Number.isInteger(Number(((value - low) / step).toFixed(6)));
    if (onStep && value >= low && value <= high) return null;
    return step === 1
      ? { key: 'lifeValueRatingRange', params: { min: format(low), max: format(high) } }
      : { key: 'lifeValueRatingStep', params: { min: format(low), max: format(high), step: format(step) } };
  }
  // A counter counts whole entries, from zero
  if (metric.type === 'counter' && (!Number.isInteger(value) || value < 0)) return { key: 'lifeValueCount' };
  if (decimalsOf(value) > MAX_DECIMALS) return { key: 'lifeValueTooPrecise', params: { count: MAX_DECIMALS } };
  if (metric.type === 'duration' && value < 0 && min === null) return { key: 'lifeValueAtLeast', params: { min: format(0) } };
  if (min !== null && max !== null && (value < min || value > max)) return { key: 'lifeValueBetween', params: { min: format(min), max: format(max) } };
  if (min !== null && value < min) return { key: 'lifeValueAtLeast', params: { min: format(min) } };
  if (max !== null && value > max) return { key: 'lifeValueAtMost', params: { max: format(max) } };
  return null;
}

/** A number as a cell shows it and reads it back: the reader's decimal mark, no thousands groups. */
export function lifeNumberFormat(language: string): (value: number) => string {
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: MAX_DECIMALS, useGrouping: false });
  return (value) => format.format(value);
}

/** An average as the reader's language writes it, to two decimals at most (3.67, not 3.666667). */
export function averageNumberFormat(language: string): (value: number) => string {
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 2, useGrouping: false });
  return (value) => format.format(value);
}

/** The key under which a metric's value for a period is kept. */
export const lifeCellKey = (metricId: number, period: string): string => `${metricId}:${period}`;

/** The earliest and latest years the API takes. */
export const FIRST_LIFE_YEAR = 1900;
export const LAST_LIFE_YEAR = 2100;

