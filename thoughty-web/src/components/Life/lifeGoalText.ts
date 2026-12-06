import type { LifeGoal, LifeLog, LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { nextSpanStart, type LifeGoalProgress } from './lifeGoals';
import { AREA_SEPARATOR } from './lifeSources';
import { lifeNumberFormat } from './lifeValues';

/** What a goal measures, found among the writer's metrics and logs. */
export interface LifeGoalTopic {
  readonly metric?: LifeMetric;
  readonly log?: LifeLog;
  /** Its area's name, before its own. */
  readonly areaName: string;
}

/** The metric or the log a goal measures, with its area's name; null when it is not listed (yet). */
export function goalTopic(goal: LifeGoal, metrics: readonly LifeMetric[], logs: readonly LifeLog[], areaName: (areaId: number) => string): LifeGoalTopic | null {
  const metric = goal.metricId === null ? undefined : metrics.find((item) => item.id === goal.metricId);
  const log = goal.logId === null ? undefined : logs.find((item) => item.id === goal.logId);
  const subject = metric ?? log;
  return subject ? { metric, log, areaName: areaName(subject.areaId) } : null;
}

/** The goal's subject named after its area: `Life › Happiness`. */
export const topicName = (topic: LifeGoalTopic): string => `${topic.areaName}${AREA_SEPARATOR}${topic.metric?.name ?? topic.log?.name ?? ''}`;

/** What a goal measures, in words: Average, Total of Pages, Items done, Periods with yes… */
export function measureLabel(goal: Pick<LifeGoal, 'measure' | 'logFieldId'>, topic: Pick<LifeGoalTopic, 'metric' | 'log'>, t: TranslationFunction): string {
  if (topic.log) {
    if (goal.measure === 'count') return t('lifeGoalMeasure_countLog');
    const field = topic.log.fields.find((item) => item.id === goal.logFieldId)?.name ?? '';
    return t(goal.measure === 'average' ? 'lifeGoalMeasure_averageField' : 'lifeGoalMeasure_totalField', { field });
  }
  if (goal.measure === 'count') return t(topic.metric?.type === 'boolean' ? 'lifeGoalMeasure_countBoolean' : 'lifeGoalMeasure_countMetric');
  return t(`lifeGoalMeasure_${goal.measure}`);
}

/** A number as the goals show it: in the reader's format, an average to two decimals at most. */
export function goalNumber(value: number, language: Language): string {
  return lifeNumberFormat(language)(Math.round(value * 100) / 100);
}

/** The span in words: this year, or from one day to another. */
export function spanText(goal: Pick<LifeGoal, 'span' | 'startsOn' | 'endsOn'>, language: Language, t: TranslationFunction): string {
  if (goal.span !== 'dates') return t(`lifeGoalSpanNow_${goal.span}`);
  return t('lifeGoalSpanNow_dates', { first: formatLifeDay(goal.startsOn ?? '', language), last: formatLifeDay(goal.endsOn ?? '', language) });
}

/** The goal in one line: "Average: at least 4, this year". */
export function goalSentence(goal: LifeGoal, topic: Pick<LifeGoalTopic, 'metric' | 'log'>, language: Language, t: TranslationFunction): string {
  return t('lifeGoalSentence', {
    measure: measureLabel(goal, topic, t),
    comparison: t(`lifeGoalComparisonWord_${goal.comparison}`),
    target: goalNumber(goal.target, language),
    span: spanText(goal, language, t),
  });
}

/** The state's word: Reached, On track, Behind the pace for now… (a limit kept to its end is "Kept within it"). */
export function stateLabel(goal: Pick<LifeGoal, 'comparison'>, progress: Pick<LifeGoalProgress, 'state'>, t: TranslationFunction): string {
  if (progress.state === 'reached' && goal.comparison === 'at_most') return t('lifeGoalState_kept');
  return t(`lifeGoalState_${progress.state}`);
}

/**
 * The gentle word under a goal that is not where it aims: how much would keep it on track by now, that there is time to
 * come back to an average, a fresh start for a limit passed, or where a goal between two days ended. Null otherwise.
 */
export function goalNote(goal: LifeGoal, progress: LifeGoalProgress, today: string, language: Language, t: TranslationFunction): string | null {
  const current = progress.current === null ? '' : goalNumber(progress.current, language);
  switch (progress.state) {
    case 'behind':
      if (goal.measure === 'average') return t(goal.comparison === 'at_least' ? 'lifeGoalBehindAverage' : 'lifeGoalAboveAverage');
      if (goal.comparison === 'at_most') return t('lifeGoalBehindLimit');
      return t('lifeGoalBehindTotal', { expected: goalNumber(Math.round(progress.expected ?? 0), language) });
    case 'over': {
      const next = nextSpanStart(goal, today);
      return next ? t('lifeGoalOverNext', { date: formatLifeDay(next, language) }) : null;
    }
    case 'ended':
      return t('lifeGoalEndedOn', { date: formatLifeDay(progress.span.last, language), current });
    default:
      return null;
  }
}

/** What the progress shows: "12 of 20", or "Average so far: 3.8"; empty while there is nothing to average. */
export function progressText(goal: LifeGoal, progress: LifeGoalProgress, language: Language, t: TranslationFunction): string {
  if (progress.current === null) return '';
  const current = goalNumber(progress.current, language);
  return goal.measure === 'average' ? t('lifeGoalAverageSoFar', { current }) : t('lifeGoalProgress', { current, target: goalNumber(goal.target, language) });
}
