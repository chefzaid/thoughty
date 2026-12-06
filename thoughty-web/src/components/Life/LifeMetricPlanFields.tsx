import type { TranslationFunction } from '../../types';
import { weekdayName } from '../../utils/calendarNames';
import type { Language } from '../../utils/translations';
import { canBeHabit, canHaveTarget, type MetricFields } from './lifeMetricDraft';
import { canBePlanned, isoWeekdaysInOrder } from './lifeWeekPlan';

interface LifeMetricPlanFieldsProps {
  readonly id: string;
  readonly fields: MetricFields;
  readonly language: Language;
  readonly set: <K extends keyof MetricFields>(key: K, value: MetricFields[K]) => void;
  /** Marks the target invalid when it is the field to fix. */
  readonly invalid: { 'aria-invalid'?: true; 'aria-describedby'?: string };
  readonly register: (element: HTMLInputElement | null) => void;
  readonly t: TranslationFunction;
}

/**
 * What a metric aims for (ADR 0029 › Goals, targets and habits): its target, read the way its direction says; whether a
 * daily or weekly yes or no is a habit; and the days of the week the typical week plans it on. Only what the metric's
 * type, frequency and direction take is shown; nothing for the others.
 */
function LifeMetricPlanFields({ id, fields, language, set, invalid, register, t }: LifeMetricPlanFieldsProps) {
  const target = canHaveTarget(fields);
  const habit = canBeHabit(fields);
  const planned = canBePlanned(fields);
  if (!target && !habit && !planned) return null;
  const toggleDay = (day: number, on: boolean) =>
    set('plannedDays', on ? [...fields.plannedDays, day] : fields.plannedDays.filter((item) => item !== day));
  return (
    <fieldset className="life-labels">
      <legend>{t('lifeMetricGoalsLegend')}</legend>
      {target && (
        <div className="life-field">
          <label htmlFor={`${id}-target`}>{t('lifeMetricTarget')}</label>
          <input
            ref={register}
            id={`${id}-target`}
            className="life-input"
            inputMode="decimal"
            value={fields.target}
            aria-describedby={invalid['aria-describedby'] ?? `${id}-target-help`}
            aria-invalid={invalid['aria-invalid']}
            onChange={(event) => set('target', event.target.value)}
          />
          <span id={`${id}-target-help`} className="life-muted">{t(fields.direction === 'lower' ? 'lifeMetricTargetHelp_lower' : 'lifeMetricTargetHelp_higher')}</span>
        </div>
      )}
      {habit && (
        <label className="life-check">
          <input type="checkbox" checked={fields.habit} onChange={(event) => set('habit', event.target.checked)} />
          <span>{t('lifeMetricHabit')}</span>
        </label>
      )}
      {planned && (
        <fieldset className="life-labels" aria-describedby={`${id}-days-help`}>
          <legend>{t('lifeMetricPlannedDays')}</legend>
          <div className="life-chips">
            {isoWeekdaysInOrder().map((day) => (
              <label key={day} className="life-check">
                <input type="checkbox" checked={fields.plannedDays.includes(day)} onChange={(event) => toggleDay(day, event.target.checked)} />
                <span>{weekdayName(day % 7, language)}</span>
              </label>
            ))}
          </div>
          <p id={`${id}-days-help`} className="life-muted">{t(fields.frequency === 'day' ? 'lifeMetricPlannedDaysHelp_daily' : 'lifeMetricPlannedDaysHelp_count')}</p>
        </fieldset>
      )}
    </fieldset>
  );
}

export default LifeMetricPlanFields;
