import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import {
  checkLifeValue,
  isNotApplicable,
  MAX_DECIMALS,
  NO_DATA_TEXT,
  parseLifeValue,
  type LifeCellValue,
  type LifeValueProblem,
} from './lifeValues';

/** The reader's words a cell reads and shows: not applicable, yes and no, how often (Never to Many), and the trends. */
export interface LifeWords {
  readonly notApplicable: string;
  readonly yes: string;
  readonly no: string;
  /** From Never (0) to Many (4). */
  readonly frequency: readonly string[];
  /** From Much worse (-2) to Much better (2). */
  readonly trend: readonly string[];
}

/** What a cell's text says: no data, not applicable, a value the metric takes, or why it takes none. */
export type ParsedLifeCell =
  | { readonly kind: 'empty' }
  | { readonly kind: 'notApplicable' }
  | { readonly kind: 'value'; readonly value: LifeCellValue }
  | { readonly kind: 'invalid'; readonly problem: LifeValueProblem };

/** A trend's marks, from `--` (-2) to `++` (2). */
export const TREND_MARKS = ['--', '-', '=', '+', '++'] as const;
/** The decimals a formula's value shows in a cell. */
const CALCULATED_DECIMALS = 2;
/** The longest text a text metric holds for a period, as the API takes it. */
export const LIFE_TEXT_MAX_LENGTH = 500;
/** What sets a marker apart from the value in a cell: `2 | breakup` (ADR 0029 › Markers typed in a cell). */
export const LIFE_MARKER_SEPARATOR = '|';
/** The longest marker, as the API takes it. */
export const LIFE_MARKER_MAX_LENGTH = 100;
const FREQUENCY_KEYS = ['lifeOftenNever', 'lifeOftenRarely', 'lifeOftenSometimes', 'lifeOftenOften', 'lifeOftenMany'];
const TREND_KEYS = ['lifeTrendMuchWorse', 'lifeTrendWorse', 'lifeTrendSame', 'lifeTrendBetter', 'lifeTrendMuchBetter'];
/** Yes and no in every language the app speaks, besides the reader's own words, without accents. */
const YES = ['yes', 'y', 'oui', 'o', 'si', 's', '1', 'x', 'true'];
const NO = ['no', 'n', 'non', '0', 'false'];
const HOURS_AND_MINUTES = /^(\d+)\s*(?:h|:)\s*(\d{1,2})?\s*(?:m|min)?$/;
const MINUTES_ONLY = /^(\d+)\s*(?:m|min)$/;
/** A partial-period share typed after a value: `4 @50%` or `4 @33.3%` (decimals take `.` or `,`). */
const COVERAGE_SUFFIX = /^([\s\S]*?)@\s*([+-]?\d+(?:[.,]\d+)?)\s*%$/;

export function lifeWords(t: TranslationFunction): LifeWords {
  return {
    notApplicable: t('lifeNotApplicableShort'),
    yes: t('lifeYes'),
    no: t('lifeNo'),
    frequency: FREQUENCY_KEYS.map((key) => t(key)),
    trend: TREND_KEYS.map((key) => t(key)),
  };
}

/** Text compared as typed: trimmed, in lower case, without accents. */
const plain = (text: string) => text.trim().toLowerCase().normalize('NFD').replaceAll(/\p{Diacritic}/gu, '');

/**
 * The option a typed text names, by index: its word, the start of only one word, or (`byPosition`) its number in the
 * list, from 1. Null when it names none.
 */
export function matchOption(options: readonly string[], typed: string, byPosition = true): number | null {
  const text = plain(typed);
  const exact = options.findIndex((option) => plain(option) === text);
  if (exact >= 0) return exact;
  const starting = options.flatMap((option, index) => (plain(option).startsWith(text) ? [index] : []));
  if (starting.length === 1) return starting[0] ?? null;
  const position = byPosition && /^\d+$/.test(text) ? Number(text) : 0;
  return position >= 1 && position <= options.length ? position - 1 : null;
}

/** The words a choice-like metric offers, in order, with the value each stands for. */
export function lifeOptions(metric: Pick<LifeMetric, 'type' | 'labels'>, words: LifeWords): { value: number; label: string }[] {
  switch (metric.type) {
    case 'choice':
      return metric.labels.map((option) => ({ value: option.value, label: option.label }));
    case 'frequency':
      return words.frequency.map((label, index) => ({ value: index, label }));
    case 'trend':
      return words.trend.map((label, index) => ({ value: index - 2, label }));
    case 'boolean':
      return [{ value: 1, label: words.yes }, { value: 0, label: words.no }];
    default:
      return [];
  }
}

/** A duration typed in hours and minutes (`7:30`, `7h30`, `45m`), in the metric's unit; null for any other text. */
function hoursAndMinutes(text: string, unit: string | null): number | null {
  if (unit !== 'hours' && unit !== 'minutes') return null;
  const both = HOURS_AND_MINUTES.exec(text);
  const minutesOnly = MINUTES_ONLY.exec(text);
  if (!both && !minutesOnly) return null;
  const minutes = both ? Number(both[1]) * 60 + Number(both[2] ?? 0) : Number(minutesOnly![1]);
  return unit === 'minutes' ? minutes : Number((minutes / 60).toFixed(MAX_DECIMALS));
}

const value = (number: number | null, text: string | null = null): ParsedLifeCell => ({ kind: 'value', value: { value: number, text, notApplicable: false } });

/**
 * Reads a cell's text for its metric's type, in the reader's words: a value, an optional partial-period share after `@`
 * (`4 @50%`), and perhaps a marker after `|` (`2 | breakup`, or `4 @50% | moved`). A marker goes only beside a value,
 * a text or not applicable; partial-period coverage goes only beside a value or a text.
 */
export function parseLifeCell(metric: LifeMetric, typed: string, words: LifeWords, format: (value: number) => string): ParsedLifeCell {
  const split = typed.indexOf(LIFE_MARKER_SEPARATOR);
  if (split < 0) return parseValueWithCoverage(metric, typed, words, format);
  const marker = typed.slice(split + 1).trim();
  if (marker.length > LIFE_MARKER_MAX_LENGTH) return { kind: 'invalid', problem: { key: 'lifeValueMarkerTooLong', params: { count: LIFE_MARKER_MAX_LENGTH } } };
  const parsed = parseValueWithCoverage(metric, typed.slice(0, split), words, format);
  switch (parsed.kind) {
    case 'empty':
      return { kind: 'invalid', problem: { key: 'lifeValueMarkerAlone' } };
    case 'notApplicable':
      return { kind: 'value', value: { value: null, text: null, notApplicable: true, marker } };
    case 'value':
      return { kind: 'value', value: { ...parsed.value, marker } };
    default:
      return parsed;
  }
}

/** Reads a value plus an optional trailing `@NN%` partial-period share (1% to 100%; 100% is a full period). */
function parseValueWithCoverage(metric: LifeMetric, typed: string, words: LifeWords, format: (value: number) => string): ParsedLifeCell {
  const match = COVERAGE_SUFFIX.exec(typed.trim());
  if (!match) return parseValue(metric, typed, words, format);
  const percent = Number(match[2]!.replace(',', '.'));
  if (!Number.isFinite(percent) || percent < 1 || percent > 100) {
    return { kind: 'invalid', problem: { key: 'lifeValueCoverageRange' } };
  }
  const parsed = parseValue(metric, match[1]!, words, format);
  if (parsed.kind === 'empty') return { kind: 'invalid', problem: { key: 'lifeValueCoverageAlone' } };
  if (parsed.kind === 'notApplicable') return { kind: 'invalid', problem: { key: 'lifeValueCoverageNotApplicable' } };
  if (parsed.kind !== 'value') return parsed;
  const coverage = Math.round((percent / 100) * 10000) / 10000;
  return coverage >= 1 ? parsed : { kind: 'value', value: { ...parsed.value, coverage } };
}

/** A text cell, up to the longest text kept. */
function parseText(trimmed: string): ParsedLifeCell {
  return trimmed.length > LIFE_TEXT_MAX_LENGTH
    ? { kind: 'invalid', problem: { key: 'lifeValueTextTooLong', params: { count: LIFE_TEXT_MAX_LENGTH } } }
    : value(null, trimmed);
}

/** A yes/no cell, in English or the reader's words. */
function parseBoolean(trimmed: string, words: LifeWords): ParsedLifeCell {
  const text = plain(trimmed);
  const yes = YES.includes(text) || text === plain(words.yes);
  if (yes || NO.includes(text) || text === plain(words.no)) return value(yes ? 1 : 0);
  return { kind: 'invalid', problem: { key: 'lifeValueYesNo', params: { yes: words.yes, no: words.no } } };
}

/** A trend cell: a mark, a number from -2 to 2, or the start of a word. */
function parseTrend(trimmed: string, words: LifeWords): ParsedLifeCell {
  const mark = trimmed.replaceAll(/[−–]/g, '-');
  const index = TREND_MARKS.indexOf(mark as (typeof TREND_MARKS)[number]);
  const number = /^[+-]?[0-2]$/.test(mark) ? Number(mark) + 2 : -1;
  const named = [index, number].find((found) => found >= 0) ?? matchOption(words.trend, trimmed, false);
  return named === null ? { kind: 'invalid', problem: { key: 'lifeValueTrend' } } : value(named - 2);
}

/** A choice or frequency cell: one of the metric's options. */
function parseOption(metric: LifeMetric, trimmed: string, words: LifeWords): ParsedLifeCell {
  const options = lifeOptions(metric, words);
  const index = matchOption(options.map((option) => option.label), trimmed);
  const chosen = index === null ? undefined : options[index];
  return chosen
    ? value(chosen.value)
    : { kind: 'invalid', problem: { key: 'lifeValueOption', params: { options: options.map((option) => option.label).join(', ') } } };
}

/** A number cell (a duration also as hours and minutes), within the metric's range. */
function parseNumber(metric: LifeMetric, trimmed: string, words: LifeWords, format: (value: number) => string): ParsedLifeCell {
  const duration = metric.type === 'duration' ? hoursAndMinutes(trimmed.toLowerCase(), metric.unit) : null;
  const parsed = duration === null ? parseLifeValue(trimmed, words.notApplicable) : { kind: 'number' as const, value: duration };
  if (parsed.kind !== 'number') return { kind: 'invalid', problem: { key: 'lifeValueNotANumber' } };
  const problem = checkLifeValue(metric, parsed.value, format);
  return problem ? { kind: 'invalid', problem } : value(parsed.value);
}

/** Reads a cell's value, without a marker. */
function parseValue(metric: LifeMetric, typed: string, words: LifeWords, format: (value: number) => string): ParsedLifeCell {
  const trimmed = typed.trim();
  // A trend's `-` is a mark (worse); every other cell reads it as no data
  if (NO_DATA_TEXT.has(trimmed) && !(metric.type === 'trend' && trimmed === '-')) return { kind: 'empty' };
  if (isNotApplicable(trimmed, words.notApplicable)) return { kind: 'notApplicable' };
  switch (metric.type) {
    case 'text':
      return parseText(trimmed);
    case 'boolean':
      return parseBoolean(trimmed, words);
    case 'trend':
      return parseTrend(trimmed, words);
    case 'choice':
    case 'frequency':
      return parseOption(metric, trimmed, words);
    default:
      return parseNumber(metric, trimmed, words, format);
  }
}

/** A duration in hours as hours and minutes (`7:30`), or a whole number of hours as it is. */
export function hoursText(hours: number, format: (value: number) => string): string {
  const minutes = Math.round(hours * 60);
  if (minutes % 60 === 0) return format(minutes / 60);
  return `${Math.trunc(minutes / 60)}:${String(Math.abs(minutes % 60)).padStart(2, '0')}`;
}

/** The partial-period coverage percentage (1..99.99) when a cell covers part of its period, or null for a full period. */
export function lifeCoveragePercent(cell: Pick<LifeCellValue, 'coverage'> | undefined): number | null {
  if (cell?.coverage === undefined || cell.coverage === null || cell.coverage <= 0 || cell.coverage >= 1) return null;
  return Number((cell.coverage * 100).toFixed(2));
}

/**
 * A cell's text: empty for no data, the short word for not applicable, or the value in its metric's words, with any
 * partial-period share (`@50%`) and marker after `|` as typed (`2 @50% | breakup`).
 */
export function lifeCellText(metric: LifeMetric, cell: LifeCellValue | undefined, words: LifeWords, format: (value: number) => string): string {
  const base = valueText(metric, cell, words, format);
  if (base === '') return '';
  const percent = lifeCoveragePercent(cell);
  const withCoverage = percent === null ? base : `${base} @${format(percent)}%`;
  if (cell?.marker === undefined || cell.marker === null) return withCoverage;
  return cell.marker === '' ? `${withCoverage} ${LIFE_MARKER_SEPARATOR}` : `${withCoverage} ${LIFE_MARKER_SEPARATOR} ${cell.marker}`;
}

function valueText(metric: LifeMetric, cell: LifeCellValue | undefined, words: LifeWords, format: (value: number) => string): string {
  if (!cell) return '';
  if (cell.notApplicable) return words.notApplicable;
  if (metric.type === 'text') return cell.text ?? '';
  if (cell.value === null) return '';
  switch (metric.type) {
    case 'trend':
      return TREND_MARKS[cell.value + 2] ?? format(cell.value);
    case 'boolean':
    case 'choice':
    case 'frequency':
      return lifeOptions(metric, words).find((option) => option.value === cell.value)?.label ?? format(cell.value);
    case 'duration':
      return metric.unit === 'hours' ? hoursText(cell.value, format) : format(cell.value);
    case 'formula':
      // A calculated value shows two decimals at most; its scores keep every one
      return format(Number(cell.value.toFixed(CALCULATED_DECIMALS)));
    default:
      return format(cell.value);
  }
}

/** What a cell's value means in words, shown on hover: a rating's label, or a trend's word. */
export function lifeCellHint(metric: LifeMetric, cell: LifeCellValue | undefined, words: LifeWords): string | null {
  if (cell?.value === null || cell?.value === undefined) return null;
  if (metric.type === 'trend') return words.trend[cell.value + 2] ?? null;
  if (metric.type === 'mood') return metric.labels.find((label) => label.value === Math.round(cell.value!))?.label ?? null;
  if (metric.type !== 'rating') return null;
  return metric.labels.find((label) => label.value === cell.value)?.label ?? null;
}

/** Whether a cell takes words rather than a number: the keyboard it asks a phone for. */
export const takesWords = (metric: Pick<LifeMetric, 'type'>): boolean => !['rating', 'number', 'duration', 'counter', 'formula', 'log', 'mood'].includes(metric.type);

/** The words a metric's cells take or show, as listed under its grid. */
export function legendItems(metric: LifeMetric, words: LifeWords, format: (value: number) => string): string[] {
  switch (metric.type) {
    case 'rating':
      return [...metric.labels].sort((a, b) => b.value - a.value).map((label) => `${format(label.value)} = ${label.label}`);
    case 'trend':
      return words.trend.map((word, index) => `${TREND_MARKS[index]} ${word}`);
    case 'boolean':
      return lifeOptions(metric, words).map((option) => option.label);
    case 'choice':
    case 'frequency':
      return lifeOptions(metric, words).map((option, index) => `${index + 1} ${option.label}`);
    default:
      return [];
  }
}
