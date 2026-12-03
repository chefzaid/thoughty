import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { lifeNumberFormat } from './lifeValues';

/** What decides a metric's summary: a metric of the writer's, or one a template offers. */
export type LifeMetricShape = Pick<LifeMetric, 'type' | 'minValue' | 'maxValue' | 'unit' | 'direction' | 'frequency'>;

/** What a metric is, in a line: its type and scale or unit, how often it is tracked, and which way is better. */
export function lifeMetricSummary(metric: LifeMetricShape, language: Language, t: TranslationFunction): string {
  const format = lifeNumberFormat(language);
  const range = metric.minValue !== null || metric.maxValue !== null
    ? `${metric.minValue === null ? '' : format(metric.minValue)}–${metric.maxValue === null ? '' : format(metric.maxValue)}`
    : '';
  const kind = metric.type === 'rating'
    ? t('lifeSummaryRating', { range })
    : [t('lifeMetricTypeNumber'), metric.unit, range].filter(Boolean).join(' · ');
  const direction = { higher: 'lifeDirectionHigher', lower: 'lifeDirectionLower', neutral: 'lifeDirectionNeutral' }[metric.direction];
  return [kind, t(metric.frequency === 'month' ? 'lifeFrequencyMonth' : 'lifeFrequencyYear'), t(direction)].join(' · ');
}
