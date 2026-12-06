import type { LifeArea, LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { useQuietMode } from '../QuietMode/quietMode';
import { rangeOf } from './lifeDates';
import { habitMark, habitStreak, MIN_HABIT_STREAK, recentHabitMarks, type HabitMark } from './lifeHabits';
import { periodOfDay } from './lifeSequence';
import { lifePeriodText } from './lifeStatsFormat';

interface LifeHabitsSectionProps {
  readonly habits: readonly LifeMetric[];
  readonly areas: readonly LifeArea[];
  readonly values: ReadonlyMap<string, LifeValue>;
  readonly today: string;
  readonly language: Language;
  /** Checks a habit off for a period, or takes the check back. */
  readonly onCheck: (metric: LifeMetric, period: string, done: boolean) => void;
  readonly t: TranslationFunction;
}

const MARKS: Record<HabitMark, string> = { done: '✓', notDone: '·', skipped: '–', outside: ' ' };

/**
 * The writer's habits: each one's check-off for today or this week, the last periods as marks, and its streak while it
 * runs, as the writing streak shows it. A streak that ended is never counted or mentioned; quiet mode leaves the streak
 * out and keeps the check-off. On the goals page, and in a dashboard's widget (`level` 4).
 */
export function LifeHabitList({ habits, areas, values, today, language, onCheck, level = 3, t }: LifeHabitsSectionProps & { readonly level?: 3 | 4 }) {
  const quiet = useQuietMode();
  const Heading = level === 3 ? 'h3' : 'h4';
  return habits.length === 0 ? <p className="life-muted">{t('lifeHabitsEmpty')}</p> : (
        <ul className="life-list">
          {habits.map((metric) => {
            const area = areas.find((item) => item.id === metric.areaId) ?? null;
            const range = rangeOf(area, metric);
            const period = periodOfDay(metric.frequency, today);
            const mark = habitMark(metric, period, values, range);
            const done = mark === 'done';
            const daily = metric.frequency === 'day';
            const streak = habitStreak(metric, values, range, today);
            const doneLabel = t(daily ? 'lifeHabitDoneToday' : 'lifeHabitDoneWeek');
            return (
              <li key={metric.id} className="life-card life-habit">
                <span className="life-card-icon" aria-hidden="true">{area?.icon || '🌱'}</span>
                <div className="life-card-text">
                  <Heading className="life-goal-name">{metric.name}</Heading>
                  <p className="life-muted">{area?.name ?? ''}</p>
                  {!quiet && streak >= MIN_HABIT_STREAK && (
                    <p className="life-habit-streak">
                      {pluralPhrase(t, daily ? 'lifeHabitStreakDays' : 'lifeHabitStreakWeeks', streak, language)}
                      {!done && <span className="life-muted"> {t(daily ? 'lifeHabitOpenToday' : 'lifeHabitOpenWeek')}</span>}
                    </p>
                  )}
                  <ul className="life-habit-marks" aria-label={t('lifeHabitRecent')}>
                    {recentHabitMarks(metric, values, range, today).map((recent) => {
                      const label = t(`lifeHabitMark_${recent.mark}`, { period: lifePeriodText(metric.frequency, recent.period, language, t) });
                      return (
                        <li key={recent.period} className={`life-habit-mark is-${recent.mark}`} title={label}>
                          <span aria-hidden="true">{MARKS[recent.mark]}</span>
                          <span className="sr-only">{label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="life-card-actions">
                  {mark === 'outside' ? <span className="life-muted">{t('lifeHabitOutside')}</span> : (
                    <button
                      type="button"
                      className={`life-button life-habit-check ${done ? 'is-done' : ''}`}
                      aria-pressed={done}
                      aria-label={t('lifeHabitCheckNamed', { name: metric.name, done: doneLabel })}
                      onClick={() => onCheck(metric, period, !done)}
                    >
                      <span className={`codicon ${done ? 'codicon-pass-filled' : 'codicon-circle-large'}`} aria-hidden="true" /> {doneLabel}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
  );
}

/** The goals page's section of habits. */
function LifeHabitsSection(props: LifeHabitsSectionProps) {
  return (
    <section className="life-section" aria-labelledby="life-habits-title">
      <h2 id="life-habits-title" className="life-section-title">{props.t('lifeHabitsSection')}</h2>
      <LifeHabitList {...props} />
    </section>
  );
}

export default LifeHabitsSection;
