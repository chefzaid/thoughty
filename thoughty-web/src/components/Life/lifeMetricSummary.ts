import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import type { DURATION_UNITS } from './lifeMetricDraft';
import { weekdayName } from '../../utils/calendarNames';
import { lifeNumberFormat } from './lifeValues';
import { isoWeekdaysInOrder } from './lifeWeekPlan';

/** What decides a metric's summary: a metric of the writer's, or one a template offers. */
export type LifeMetricShape = Pick<LifeMetric, 'type' | 'minValue' | 'maxValue' | 'unit' | 'direction' | 'frequency' | 'labels'>;

/** Each type's name in the metric form and the summaries. */
export const LIFE_TYPE_KEYS: Record<LifeMetric['type'], string> = {
  rating: 'lifeMetricTypeRating',
  number: 'lifeMetricTypeNumber',
  duration: 'lifeMetricTypeDuration',
  boolean: 'lifeMetricTypeBoolean',
  choice: 'lifeMetricTypeChoice',
  frequency: 'lifeMetricTypeFrequency',
  trend: 'lifeMetricTypeTrend',
  text: 'lifeMetricTypeText',
  counter: 'lifeMetricTypeCounter',
  mood: 'lifeMetricTypeMood',
  formula: 'lifeMetricTypeFormula',
  log: 'lifeMetricTypeLog',
};

export const FREQUENCY_KEYS: Record<LifeMetric['frequency'], string> = {
  day: 'lifeFrequencyDay',
  week: 'lifeFrequencyWeek',
  month: 'lifeFrequencyMonth',
  quarter: 'lifeFrequencyQuarter',
  year: 'lifeFrequencyYear',
};

/** The units of time a duration counts in, as the API names them, with their words. */
export const DURATION_UNIT_KEYS: Record<(typeof DURATION_UNITS)[number], string> = {
  minutes: 'lifeUnitMinutes',
  hours: 'lifeUnitHours',
  days: 'lifeUnitDays',
  weeks: 'lifeUnitWeeks',
  months: 'lifeUnitMonths',
  years: 'lifeUnitYears',
};

/** A metric's unit as the reader reads it: a duration's unit of time in their words, a number's as written. */
export function unitText(metric: Pick<LifeMetric, 'type' | 'unit'>, t: TranslationFunction): string | null {
  if (metric.type === 'duration' && metric.unit) {
    const key = (DURATION_UNIT_KEYS as Partial<Record<string, string>>)[metric.unit];
    return key ? t(key).toLocaleLowerCase() : metric.unit;
  }
  return metric.type === 'number' || metric.type === 'formula' || metric.type === 'log' ? metric.unit : null;
}

/** A metric's name with its unit, as a grid names it: Weight (kg), Sleep (hours). */
export function metricCaption(metric: Pick<LifeMetric, 'name' | 'type' | 'unit'>, t: TranslationFunction): string {
  const unit = unitText(metric, t);
  return unit ? `${metric.name} (${unit})` : metric.name;
}

/**
 * What a metric is, in a line: its type with its scale, unit or options, how often it is tracked, and which way is
 * better (left out for a choice and a text, which have no better way).
 */
export function lifeMetricSummary(metric: LifeMetricShape, language: Language, t: TranslationFunction): string {
  const direction = { higher: 'lifeDirectionHigher', lower: 'lifeDirectionLower', neutral: 'lifeDirectionNeutral' }[metric.direction];
  const showsDirection = metric.type !== 'choice' && metric.type !== 'text';
  return [lifeDefinitionSummary(metric, language, t), ...(showsDirection ? [t(direction)] : [])].join(' · ');
}

/** How a metric's values read: its type with its scale, unit or options, and how often it is tracked. */
export function lifeDefinitionSummary(metric: LifeMetricShape, language: Language, t: TranslationFunction): string {
  const format = lifeNumberFormat(language);
  const range = metric.minValue !== null || metric.maxValue !== null
    ? `${metric.minValue === null ? '' : format(metric.minValue)}–${metric.maxValue === null ? '' : format(metric.maxValue)}`
    : '';
  let kind: string;
  switch (metric.type) {
    case 'rating':
      kind = t('lifeSummaryRating', { range });
      break;
    case 'number':
      kind = [t('lifeMetricTypeNumber'), metric.unit, range].filter(Boolean).join(' · ');
      break;
    case 'formula':
    case 'log':
      kind = [t(LIFE_TYPE_KEYS[metric.type]), metric.unit].filter(Boolean).join(' · ');
      break;
    case 'duration':
      kind = [t('lifeSummaryDuration', { unit: unitText(metric, t) ?? '' }), range].filter(Boolean).join(' · ');
      break;
    case 'choice':
      kind = t('lifeSummaryChoice', { options: metric.labels.map((option) => option.label).join(', ') });
      break;
    default:
      kind = t(LIFE_TYPE_KEYS[metric.type]);
  }
  return [kind, t(FREQUENCY_KEYS[metric.frequency])].join(' · ');
}


/**
 * What a metric aims for, in words (slice 12): its target read with its direction, whether it is a habit, and the days
 * of the week it is planned on, in the writer's order; null for none.
 */
export function lifePlanSummary(metric: Pick<LifeMetric, 'target' | 'habit' | 'plannedDays' | 'direction'>, language: Language, t: TranslationFunction): string | null {
  const parts: string[] = [];
  if (metric.target !== null && metric.target !== undefined) {
    const comparison = t(metric.direction === 'lower' ? 'lifeGoalComparisonWord_at_most' : 'lifeGoalComparisonWord_at_least');
    parts.push(t('lifeMetricTargetSummary', { comparison, target: lifeNumberFormat(language)(metric.target) }));
  }
  if (metric.habit) parts.push(t('lifeMetricHabitSummary'));
  const days = isoWeekdaysInOrder().filter((day) => (metric.plannedDays ?? []).includes(day));
  if (days.length > 0) parts.push(t('lifeMetricPlanSummary', { days: days.map((day) => weekdayName(day % 7, language, 'short')).join(', ') }));
  return parts.length > 0 ? parts.join(' · ') : null;
}
