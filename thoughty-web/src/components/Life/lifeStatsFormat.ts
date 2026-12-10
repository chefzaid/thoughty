import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { hoursText, lifeCellText, lifeOptions, TREND_MARKS, type LifeWords } from './lifeCells';
import { formatLifeDay } from './lifeDates';
import { LIFE_TYPE_KEYS, unitText } from './lifeMetricSummary';
import { periodYear, weekPeriod } from './lifePeriods';
import { yearOfPeriod } from './lifeSequence';
import type { LifeExtreme, LifeRun, LifeSummary } from './lifeStats';
import { lifeNumberFormat } from './lifeValues';

/** Scores in the reader's words: averages, values, shares, periods and runs (ADR 0029 › Scores and charts). */

const WEEK_MS = 7 * 86_400_000;
const RUN_KEYS: Record<LifeMetric['frequency'], string> = {
  day: 'lifeRunDays',
  week: 'lifeRunWeeks',
  month: 'lifeRunMonths',
  quarter: 'lifeRunQuarters',
  year: 'lifeRunYears',
};

/** A period written for the reader: 2 March 2026, week 10 of 2026, March 2026, Quarter 1 2026, 2026. */
export function lifePeriodText(frequency: LifeMetric['frequency'], period: string, language: Language, t: TranslationFunction): string {
  switch (frequency) {
    case 'day':
      return formatLifeDay(period, language);
    case 'week': {
      const year = yearOfPeriod('week', period);
      const week = Math.round((Date.parse(`${period}T00:00:00Z`) - Date.parse(`${weekPeriod(year, 1)}T00:00:00Z`)) / WEEK_MS) + 1;
      return t('lifeWeekOf', { week, year });
    }
    case 'month':
      return new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${period}-01T00:00:00Z`));
    case 'quarter':
      return `${t('lifeQuarterFull', { quarter: period.slice(6) })} ${periodYear(period)}`;
    default:
      return period;
  }
}

/** A month written short for a chart's axis and table (Mar 2026). */
export function shortMonthText(month: string, language: Language): string {
  return new Intl.DateTimeFormat(language, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
}

/** A share as a whole percentage (40 %). */
export function shareText(share: number, language: Language): string {
  return new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 0 }).format(share);
}

/**
 * An average (or any score that is not a recorded value) in the metric's words: a rating, how often or a trend with one
 * decimal and the nearest word; yes or no as the share of yes; a duration in hours as hours and minutes; a number with
 * up to two decimals and its unit.
 */
export function averageText(metric: LifeMetric, average: number, words: LifeWords, language: Language, t: TranslationFunction): string {
  const decimal = new Intl.NumberFormat(language, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(average);
  const nearest = Math.round(average);
  switch (metric.type) {
    case 'rating': {
      const label = metric.labels.find((each) => each.value === nearest)?.label;
      return label ? `${decimal} · ${label}` : decimal;
    }
    case 'frequency':
      return `${decimal} · ${words.frequency[nearest] ?? ''}`;
    case 'trend':
      return `${decimal} · ${TREND_MARKS[nearest + 2] ?? ''} ${words.trend[nearest + 2] ?? ''}`.trim();
    case 'boolean':
      return t('lifeShareYes', { share: shareText(average, language) });
    case 'duration':
      if (metric.unit === 'hours') return hoursText(average, lifeNumberFormat(language));
      break;
    default:
      break;
  }
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(average);
  const unit = unitText(metric, t);
  return unit ? `${number} ${unit}` : number;
}

/** A value as recorded, in the metric's words (5, Yes, Often, ++, 7:30), with a number's unit. */
export function scoreText(metric: LifeMetric, value: number, words: LifeWords, language: Language, t: TranslationFunction): string {
  const text = lifeCellText(metric, { value, text: null, notApplicable: false }, words, lifeNumberFormat(language));
  const unit = metric.type === 'number' || metric.type === 'formula' || metric.type === 'log' ? unitText(metric, t) : null;
  // A rating's word for its value; the journal's mood's for the nearest mood, its values being averages
  const scaled = metric.type === 'mood' ? Math.round(value) : value;
  const label = metric.type === 'rating' || metric.type === 'mood' ? metric.labels.find((each) => each.value === scaled)?.label : undefined;
  return [unit ? `${text} ${unit}` : text, label].filter(Boolean).join(' · ');
}

/** What a summary sums up in one line: its average, or for a choice the option chosen most often and its share. */
export function headlineText(metric: LifeMetric, summary: LifeSummary, words: LifeWords, language: Language, t: TranslationFunction): string | null {
  if (summary.average !== null) return averageText(metric, summary.average, words, language, t);
  if (metric.type !== 'choice' || summary.count === 0) return null;
  const [value, count] = [...summary.shares.entries()].sort((left, right) => right[1] - left[1])[0]!;
  const option = lifeOptions(metric, words).find((each) => each.value === value)?.label ?? String(value);
  return t('lifeMostOften', { option, share: shareText(count / summary.count, language) });
}

/** A run in words: 5 months in a row, from March 2025 to July 2025. */
export function runText(frequency: LifeMetric['frequency'], run: LifeRun, language: Language, t: TranslationFunction): string {
  return pluralPhrase(t, RUN_KEYS[frequency], run.length, language, {
    first: lifePeriodText(frequency, run.first, language, t),
    last: lifePeriodText(frequency, run.last, language, t),
  });
}

/** What a metric's values are on, without how often: Rating 1–5, Yes or no, Number (kg). */
export function scaleText(metric: LifeMetric, language: Language, t: TranslationFunction): string {
  const format = lifeNumberFormat(language);
  if (metric.type === 'rating') return t('lifeSummaryRating', { range: `${format(metric.minValue ?? 1)}–${format(metric.maxValue ?? 5)}` });
  const unit = unitText(metric, t);
  return unit ? `${t(LIFE_TYPE_KEYS[metric.type])} (${unit})` : t(LIFE_TYPE_KEYS[metric.type]);
}

/** An extreme in words, with the period it was last reached in. */
export function extremeProps(metric: LifeMetric, extreme: LifeExtreme | null, words: LifeWords, language: Language, t: TranslationFunction) {
  return extreme
    ? { text: scoreText(metric, extreme.value, words, language, t), when: lifePeriodText(metric.frequency, extreme.period, language, t) }
    : { text: null };
}
