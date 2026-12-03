import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { lifeDefinitionSummary } from './lifeMetricSummary';

/** The metric this one succeeds (ADR 0029 › Versioning), if it is in the list. */
export const predecessorOf = (metric: LifeMetric, metrics: readonly LifeMetric[]): LifeMetric | null =>
  (metric.replacesMetricId === null ? null : metrics.find((other) => other.id === metric.replacesMetricId) ?? null);

/** The metric that succeeds this one, if it is in the list. */
export const successorOf = (metric: LifeMetric, metrics: readonly LifeMetric[]): LifeMetric | null =>
  (metric.replacedByMetricId === null ? null : metrics.find((other) => other.id === metric.replacedByMetricId) ?? null);

/**
 * The metric whose values this one's grid shows before it starts, read with that metric's own definition: the one it
 * succeeds, when it is tracked as often. Values of another frequency would not fit its periods.
 */
export function earlierMetricOf(metric: LifeMetric, metrics: readonly LifeMetric[]): LifeMetric | null {
  const predecessor = predecessorOf(metric, metrics);
  return predecessor && predecessor.frequency === metric.frequency ? predecessor : null;
}

/** What a metric succeeds or was redefined as, in words; null for neither. */
export function successionNote(metric: LifeMetric, metrics: readonly LifeMetric[], language: Language, t: TranslationFunction): string | null {
  const successor = successorOf(metric, metrics);
  if (successor?.startsOn) return t('lifeSucceededBy', { name: successor.name, date: formatLifeDay(successor.startsOn, language) });
  const predecessor = predecessorOf(metric, metrics);
  if (predecessor?.endsOn) {
    return t('lifeSucceeds', { name: predecessor.name, summary: lifeDefinitionSummary(predecessor, language, t), date: formatLifeDay(predecessor.endsOn, language) });
  }
  return null;
}
