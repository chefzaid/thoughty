import type { LifeArea, LifeEra, LifeEvent, LifeGoal, LifeLog, LifeLogItem, LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import type { StatsData } from '../Stats/emptyStats';
import type { LifeWords } from './lifeCells';
import type { LifeGoalsData } from './useLifeGoals';
import type { LifeScoreData } from './useLifeScores';

/** What a dashboard's widgets read, gathered once for the whole dashboard. */
export interface LifeWidgetContext {
  readonly areas: readonly LifeArea[];
  /** Every metric of the writer's non-sensitive areas, archived ones included. */
  readonly metrics: readonly LifeMetric[];
  readonly logs: readonly LifeLog[];
  /** Widgets pointing at a metric or log in a sensitive area: left off dashboards while viewing, removable while arranging. */
  readonly hiddenWidgetIds: ReadonlySet<number>;
  /** The values of the areas the metric charts and the habits read, their formulas worked out. */
  readonly values: ReadonlyMap<string, LifeValue>;
  readonly valuesReady: boolean;
  readonly scores: LifeScoreData;
  /** The items of each log a widget lists, by log. */
  readonly items: ReadonlyMap<number, readonly LifeLogItem[]>;
  readonly goals: readonly LifeGoal[] | undefined;
  readonly goalsData: LifeGoalsData;
  /** The writer's life events, the earliest first; undefined until read, and unread without an events or a metric widget. */
  readonly events: readonly LifeEvent[] | undefined;
  /** The writer's life eras, for the bands behind a metric's chart. */
  readonly eras: readonly LifeEra[];
  /** The journal's statistics, for its activity and moods; undefined until read. */
  readonly stats: StatsData | undefined;
  readonly statsFailed: boolean;
  readonly today: string;
  readonly language: Language;
  readonly quiet: boolean;
  readonly words: LifeWords;
  /** Checks a habit off for a period, or takes the check back. */
  readonly onCheck: (metric: LifeMetric, period: string, done: boolean) => void;
  readonly t: TranslationFunction;
}
