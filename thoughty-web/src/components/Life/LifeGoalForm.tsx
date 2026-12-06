import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeGoal, LifeGoalDraft, LifeLog, LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import {
  chosenTopic,
  countsPeriods,
  GOAL_NAME_MAX_LENGTH,
  goalDraft,
  goalFields,
  goalMetrics,
  measuredFields,
  spansFor,
  type GoalFields,
  type GoalProblem,
} from './lifeGoalDraft';
import { AREA_SEPARATOR } from './lifeSources';

interface LifeGoalFormProps {
  /** The goal being changed; undefined to set one. */
  readonly goal?: LifeGoal;
  readonly metrics: readonly LifeMetric[];
  readonly logs: readonly LifeLog[];
  readonly areaName: (areaId: number) => string;
  /** Saves the goal; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeGoalDraft) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/**
 * A goal's settings: the metric or log it measures (named after its area), what it measures (an average, a total, the
 * periods meeting the metric's target or with yes, a log's items done or a field of theirs), whether to reach the target
 * or stay within it, the target, and the span (each week, month, quarter or year, or between two days); a name is
 * optional. Only the spans that hold whole periods of the metric are offered.
 */
function LifeGoalForm({ goal, metrics, logs, areaName, onSubmit, onCancel, t }: LifeGoalFormProps) {
  const [fields, setFields] = useState<GoalFields>(() => goalFields(goal));
  const [problem, setProblem] = useState<(GoalProblem & { message?: string }) | null>(null);
  const [saving, setSaving] = useState(false);
  const firstFieldOf = useRef<Partial<Record<GoalProblem['field'], HTMLInputElement | HTMLSelectElement | null>>>({});
  const id = useId();
  const errorId = `${id}-error`;
  const offered = goalMetrics(metrics);
  const { metric, log } = chosenTopic(fields.subject, offered, logs);
  const fieldsOfLog = measuredFields(log);
  const spans = spansFor(metric);
  const set = <K extends keyof GoalFields>(key: K, value: GoalFields[K]) => setFields((current) => ({ ...current, [key]: value }));
  const invalid = (field: GoalProblem['field']) => (problem?.field === field && !problem.message ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {});
  const register = (field: GoalProblem['field']) => (element: HTMLInputElement | HTMLSelectElement | null) => { firstFieldOf.current[field] = element; };
  const named = (item: { areaId: number; name: string }) => `${areaName(item.areaId)}${AREA_SEPARATOR}${item.name}`;

  const choose = (subject: string) => {
    const chosen = chosenTopic(subject, offered, logs);
    const measure: GoalFields['measure'] = chosen.log || chosen.metric?.type === 'boolean' ? 'count' : 'average';
    const span = spansFor(chosen.metric).includes(fields.span) ? fields.span : 'year';
    setFields((current) => ({ ...current, subject, measure, span, logFieldId: '' }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const checked = goalDraft(fields, offered, logs);
    if ('problem' in checked) {
      setProblem(checked.problem);
      firstFieldOf.current[checked.problem.field]?.focus();
      return;
    }
    setSaving(true);
    setProblem(null);
    const error = await onSubmit(checked.draft);
    setSaving(false);
    if (error) setProblem({ field: 'subject', key: '', message: error });
  };

  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{t(goal ? 'lifeGoalEditTitle' : 'lifeGoalAdd')}</legend>
        <div className="life-form-grid">
          <label className="life-field life-field--wide" htmlFor={`${id}-subject`}>
            <span>{t('lifeGoalSubject')}</span>
            <select ref={register('subject')} id={`${id}-subject`} className="life-input" value={fields.subject} onChange={(event) => choose(event.target.value)} {...invalid('subject')}>
              <option value="">{t('lifeGoalSubjectChoose')}</option>
              {offered.length > 0 && (
                <optgroup label={t('lifeGoalSubjectMetrics')}>
                  {offered.map((item) => <option key={item.id} value={`metric:${item.id}`}>{named(item)}</option>)}
                </optgroup>
              )}
              {logs.length > 0 && (
                <optgroup label={t('lifeGoalSubjectLogs')}>
                  {logs.map((item) => <option key={item.id} value={`log:${item.id}`}>{named(item)}</option>)}
                </optgroup>
              )}
            </select>
          </label>
          <label className="life-field" htmlFor={`${id}-measure`}>
            <span>{t('lifeGoalMeasure')}</span>
            <select ref={register('measure')} id={`${id}-measure`} className="life-input" value={fields.measure} onChange={(event) => set('measure', event.target.value as GoalFields['measure'])} {...invalid('measure')}>
              {log ? (
                <>
                  <option value="count">{t('lifeGoalMeasure_countLog')}</option>
                  {fieldsOfLog.length > 0 && <option value="total">{t('lifeGoalMeasure_total')}</option>}
                  {fieldsOfLog.length > 0 && <option value="average">{t('lifeGoalMeasure_average')}</option>}
                </>
              ) : (
                <>
                  <option value="average">{t('lifeGoalMeasure_average')}</option>
                  <option value="total">{t('lifeGoalMeasure_total')}</option>
                  <option value="count">{t(metric?.type === 'boolean' ? 'lifeGoalMeasure_countBoolean' : 'lifeGoalMeasure_countMetric')}</option>
                </>
              )}
            </select>
          </label>
          {log && fields.measure !== 'count' && (
            <label className="life-field" htmlFor={`${id}-field`}>
              <span>{t('lifeGoalField')}</span>
              <select id={`${id}-field`} className="life-input" value={fields.logFieldId} onChange={(event) => set('logFieldId', event.target.value)}>
                <option value="">{t('lifeGoalFieldRequired')}</option>
                {fieldsOfLog.map((field) => <option key={field.id} value={String(field.id)}>{field.name}</option>)}
              </select>
            </label>
          )}
          <label className="life-field" htmlFor={`${id}-comparison`}>
            <span>{t('lifeGoalComparison')}</span>
            <select id={`${id}-comparison`} className="life-input" value={fields.comparison} onChange={(event) => set('comparison', event.target.value as GoalFields['comparison'])}>
              <option value="at_least">{t('lifeGoalComparison_at_least')}</option>
              <option value="at_most">{t('lifeGoalComparison_at_most')}</option>
            </select>
          </label>
          <label className="life-field" htmlFor={`${id}-target`}>
            <span>{t('lifeGoalTarget')}</span>
            <input ref={register('target')} id={`${id}-target`} className="life-input" inputMode="decimal" value={fields.target} onChange={(event) => set('target', event.target.value)} {...invalid('target')} />
          </label>
          <label className="life-field" htmlFor={`${id}-span`}>
            <span>{t('lifeGoalSpan')}</span>
            <select id={`${id}-span`} className="life-input" value={spans.includes(fields.span) ? fields.span : 'year'} onChange={(event) => set('span', event.target.value as GoalFields['span'])}>
              {spans.map((span) => <option key={span} value={span}>{t(`lifeGoalSpan_${span}`)}</option>)}
            </select>
          </label>
          {fields.span === 'dates' && (
            <>
              <label className="life-field" htmlFor={`${id}-from`}>
                <span>{t('lifeGoalStartsOn')}</span>
                <input ref={register('dates')} id={`${id}-from`} type="date" className="life-input" min="1900-01-01" max="2100-12-31" value={fields.startsOn} onChange={(event) => set('startsOn', event.target.value)} {...invalid('dates')} />
              </label>
              <label className="life-field" htmlFor={`${id}-to`}>
                <span>{t('lifeGoalEndsOn')}</span>
                <input id={`${id}-to`} type="date" className="life-input" min="1900-01-01" max="2100-12-31" value={fields.endsOn} onChange={(event) => set('endsOn', event.target.value)} {...invalid('dates')} />
              </label>
            </>
          )}
          <label className="life-field life-field--wide" htmlFor={`${id}-name`}>
            <span>{t('lifeGoalName')}</span>
            <input id={`${id}-name`} className="life-input privacy-text" value={fields.name} maxLength={GOAL_NAME_MAX_LENGTH} onChange={(event) => set('name', event.target.value)} />
          </label>
        </div>
        {metric && fields.measure === 'count' && !countsPeriods(metric) && <p className="life-muted">{t('lifeGoalNeedsTarget')}</p>}
        {log && fieldsOfLog.length === 0 && <p className="life-muted">{t('lifeGoalNoField')}</p>}
        {problem && <p id={errorId} className="life-error" role="alert">{problem.message ?? t(problem.key)}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{t(goal ? 'save' : 'lifeGoalAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeGoalForm;
