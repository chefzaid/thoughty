import type { LifeMetric, LifeValue } from '../../services/api';

/** What a cell holds: a number (zero included) or not applicable. A period without one has no data. */
export type LifeCellValue = Pick<LifeValue, 'value' | 'notApplicable'>;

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

const NO_DATA_TEXT = new Set(['', '-', '?']);
/** Typed in any language, besides the reader's own short word for it. */
const NOT_APPLICABLE_TEXT = ['n/a', 'na'];
const NUMBER_TEXT = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;
const MAX_DECIMALS = 6;
/** The API's bound on any number recorded. */
const NUMBER_LIMIT = 1e12;

/**
 * Reads a cell's text as the writer typed it. Decimals take a point or, as French and Spanish write them, a comma;
 * spaces (thousands groups) are ignored.
 */
export function parseLifeValue(text: string, notApplicableWord: string): ParsedLifeValue {
  const trimmed = text.trim().toLowerCase();
  if (NO_DATA_TEXT.has(trimmed)) return { kind: 'empty' };
  if (NOT_APPLICABLE_TEXT.includes(trimmed) || trimmed === notApplicableWord.trim().toLowerCase()) return { kind: 'notApplicable' };
  let compact = trimmed.replaceAll(/\s/g, '');
  if (compact.includes(',') && !compact.includes('.')) compact = compact.replace(',', '.');
  if (!NUMBER_TEXT.test(compact)) return { kind: 'invalid' };
  return { kind: 'number', value: Number(compact) };
}

function decimalsOf(value: number): number {
  const [, decimals = ''] = String(value).split('.');
  return String(value).includes('e') ? MAX_DECIMALS + 1 : decimals.length;
}

/** Why the metric cannot hold this number, or null when it can: a rating takes a whole value of its scale. */
export function checkLifeValue(metric: LifeMetric, value: number, format: (value: number) => string): LifeValueProblem | null {
  const { minValue: min, maxValue: max } = metric;
  if (!Number.isFinite(value) || Math.abs(value) > NUMBER_LIMIT) return { key: 'lifeValueTooLarge' };
  if (metric.type === 'rating') {
    // The API gives every rating its scale, 1 to 5 unless the writer chose another
    const [low, high] = [min ?? 1, max ?? 5];
    return Number.isInteger(value) && value >= low && value <= high
      ? null
      : { key: 'lifeValueRatingRange', params: { min: format(low), max: format(high) } };
  }
  if (decimalsOf(value) > MAX_DECIMALS) return { key: 'lifeValueTooPrecise', params: { count: MAX_DECIMALS } };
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

/** A cell's text: empty for no data, the short word for not applicable, or the number. */
export function lifeValueText(cell: LifeCellValue | undefined, format: (value: number) => string, notApplicableWord: string): string {
  if (!cell) return '';
  if (cell.notApplicable || cell.value === null) return notApplicableWord;
  return format(cell.value);
}

/** The label a rating's value has, if the writer gave it one. */
export function ratingLabel(metric: LifeMetric, value: number | null | undefined): string | null {
  if (metric.type !== 'rating' || value === null || value === undefined) return null;
  return metric.labels.find((label) => label.value === value)?.label ?? null;
}

/** The key under which a metric's value for a period is kept. */
export const lifeCellKey = (metricId: number, period: string): string => `${metricId}:${period}`;

/** A month's period (`YYYY-MM`, `month` from 1) and a year's (`YYYY`), as the API names them. */
export const monthPeriod = (year: number, month: number): string => `${year}-${String(month).padStart(2, '0')}`;
export const yearPeriod = (year: number): string => String(year);

/** The earliest and latest years the API takes. */
export const FIRST_LIFE_YEAR = 1900;
export const LAST_LIFE_YEAR = 2100;

/** The year of a period's name. */
export const periodYear = (period: string): number => Number(period.slice(0, 4));
