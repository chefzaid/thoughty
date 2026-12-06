import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { hasAverage, type LifeSeries } from './lifeStats';
import { lifePeriodText } from './lifeStatsFormat';

/**
 * Personal records of a metric (ADR 0029 › Area scores and dashboards), beside the journal's: where its latest period
 * stands among all of them, "November 2026 was your 3rd best month". Only for a metric tracked monthly, quarterly or
 * yearly with a better way, so a day or a week never ranks among hundreds.
 */
export interface LifeRecord {
  readonly period: string;
  readonly value: number;
  /** 1 for the best; periods as good share a rank. */
  readonly rank: number;
  /** How many periods hold a value, the latest among them. */
  readonly count: number;
}

const RANKED: readonly LifeMetric['frequency'][] = ['month', 'quarter', 'year'];
/** A record needs this many periods to rank among. */
const FEWEST_RANKED = 3;

/** Where the latest period with a value stands among the series' periods; null when it does not rank. */
export function latestRecord(series: LifeSeries): LifeRecord | null {
  const { metric } = series;
  if (metric.direction === 'neutral' || !hasAverage(metric) || !RANKED.includes(metric.frequency)) return null;
  const present = series.points.flatMap((point) => (point.value === null ? [] : [{ period: point.period, value: point.value }]));
  const latest = present.at(-1);
  if (!latest || present.length < FEWEST_RANKED) return null;
  const better = (value: number) => (metric.direction === 'higher' ? value > latest.value : value < latest.value);
  return { period: latest.period, value: latest.value, rank: 1 + present.filter((point) => better(point.value)).length, count: present.length };
}

/** A rank as an ordinal in the reader's language: 3rd, 3e, 3.º. */
export function ordinalText(rank: number, language: Language, t: TranslationFunction): string {
  const form = new Intl.PluralRules(language, { type: 'ordinal' }).select(rank);
  return t(`lifeOrdinal_${['one', 'two', 'few'].includes(form) ? form : 'other'}`, { rank });
}

/** A record in words: "November 2026: your best month of 84", or "…your 3rd best month of 84". */
export function recordText(metric: Pick<LifeMetric, 'frequency'>, record: LifeRecord, language: Language, t: TranslationFunction): string {
  const period = lifePeriodText(metric.frequency, record.period, language, t);
  const count = new Intl.NumberFormat(language).format(record.count);
  if (record.rank === 1) return t(`lifeRecordBest_${metric.frequency}`, { period, count });
  return t(`lifeRecordRank_${metric.frequency}`, { period, count, rank: ordinalText(record.rank, language, t) });
}
