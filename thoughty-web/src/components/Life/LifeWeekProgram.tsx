import type { LifeArea, LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { weekdayName } from '../../utils/calendarNames';
import type { Language } from '../../utils/translations';
import { useQuietMode } from '../QuietMode/quietMode';
import { formatLifeDay, rangeOf } from './lifeDates';
import { lifePeriodText } from './lifeStatsFormat';
import { isoWeekdayOf, isoWeekdaysInOrder, planPeriods, planWeek, type PlanDay } from './lifeWeekPlan';

interface LifeWeekProgramProps {
  /** The writer's planned metrics, each with its days of the week. */
  readonly planned: readonly LifeMetric[];
  readonly areas: readonly LifeArea[];
  readonly values: ReadonlyMap<string, LifeValue>;
  readonly today: string;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** An ISO weekday (1 for Monday) as `Date#getUTCDay` numbers it, for the weekday's name. */
const utcDay = (isoDay: number) => isoDay % 7;

/** How a day of this week went for a daily yes or no: planned and done, not done, still to come, or done unplanned. */
function dayState(day: PlanDay): 'done' | 'notDone' | 'planned' | 'extra' | null {
  if (day.planned) {
    if (day.done) return 'done';
    return day.upcoming ? 'planned' : 'notDone';
  }
  return day.done ? 'extra' : null;
}

const DAY_MARKS = { done: '✓', notDone: '○', planned: '·', extra: '✓' } as const;

/**
 * The typical week program: each day of the writer's week with what is planned on it; this week's days of each daily
 * yes or no, planned or not, with what happened; and the last periods of each count of days, planned beside done.
 * Quiet mode keeps the program and this week's marks, and leaves out the counts of days done.
 */
function LifeWeekProgram({ planned, areas, values, today, language, t }: LifeWeekProgramProps) {
  const quiet = useQuietMode();
  const daily = planned.filter((metric) => metric.frequency === 'day');
  const counted = planned.filter((metric) => metric.frequency !== 'day');
  const rangeFor = (metric: LifeMetric) => rangeOf(areas.find((area) => area.id === metric.areaId) ?? null, metric);
  const first = daily[0];
  const week = first ? planWeek(first, values, rangeFor(first), today) : [];
  return (
    <section className="life-section" aria-labelledby="life-program-title">
      <h2 id="life-program-title" className="life-section-title">{t('lifeProgramSection')}</h2>
      {planned.length === 0 ? <p className="life-muted">{t('lifeProgramEmpty')}</p> : (
        <>
          <p className="life-muted">{t('lifeProgramIntro')}</p>
          <div className="life-grid-scroll">
            <table className="life-grid life-program">
              <caption className="sr-only">{t('lifeProgramSection')}</caption>
              <thead>
                <tr><th scope="col">{t('lifeProgramDay')}</th><th scope="col">{t('lifeProgramPlanned')}</th></tr>
              </thead>
              <tbody>
                {isoWeekdaysInOrder().map((day) => {
                  const names = planned.filter((metric) => metric.plannedDays.includes(day)).map((metric) => metric.name);
                  return (
                    <tr key={day}>
                      <th scope="row">{weekdayName(utcDay(day), language)}</th>
                      <td>{names.length > 0 ? names.join(', ') : <span className="life-muted">{t('lifeProgramNothing')}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {daily.length > 0 && (
            <div className="life-grid-scroll">
              <table className="life-grid life-program">
                <caption>{t('lifeProgramThisWeek')}</caption>
                <thead>
                  <tr>
                    <td />
                    {week.map((day) => (
                      <th key={day.day} scope="col" title={formatLifeDay(day.day, language)}>{weekdayName(utcDay(isoWeekdayOf(day.day)), language, 'short')}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {daily.map((metric) => (
                    <tr key={metric.id}>
                      <th scope="row">{metric.name}</th>
                      {planWeek(metric, values, rangeFor(metric), today).map((day) => {
                        const state = dayState(day);
                        return (
                          <td key={day.day} className={`life-program-day ${state ? `is-${state}` : ''}`}>
                            {state && <span aria-hidden="true">{DAY_MARKS[state]}</span>}
                            {state && <span className="sr-only">{t('lifeProgramDayCell', { day: formatLifeDay(day.day, language), state: t(`lifeProgramDay_${state}`) })}</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!quiet && counted.map((metric) => {
            const periods = planPeriods(metric, values, rangeFor(metric), today);
            return (
              <div key={metric.id} className="life-grid-scroll">
                <table className="life-grid life-program">
                  <caption>{`${t('lifeProgramPeriods')} · ${metric.name}`}</caption>
                  <thead>
                    <tr>{periods.map((period) => <th key={period.period} scope="col">{lifePeriodText(metric.frequency, period.period, language, t)}</th>)}</tr>
                  </thead>
                  <tbody>
                    <tr>
                      {periods.map((period) => (
                        <td key={period.period} className="privacy-text">
                          {period.done === null
                            ? t('lifeProgramCellNone', { planned: period.planned })
                            : t('lifeProgramCell', { done: period.done.toLocaleString(language), planned: period.planned })}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

export default LifeWeekProgram;
