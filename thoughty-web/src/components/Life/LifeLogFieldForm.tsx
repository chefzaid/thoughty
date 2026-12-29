import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeLogField, LifeLogFieldDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { LIFE_LOG_FIELD_TYPE_KEYS, LIFE_LOG_FIELD_TYPES } from './lifeLogs';
import { LOG_NAME_MAX_LENGTH, logFieldDraft, logFieldFields, type LogFieldFields, type LogFieldProblem } from './lifeLogFieldDraft';
import { CHOICE_OPTIONS, DURATION_UNITS, METRIC_LABEL_MAX_LENGTH, METRIC_UNIT_MAX_LENGTH } from './lifeMetricDraft';
import { DURATION_UNIT_KEYS } from './lifeMetricSummary';

interface LifeLogFieldFormProps {
  /** The field being edited; undefined to add one. */
  readonly field?: LifeLogField;
  /** Its type stays as it is once items fill it. */
  readonly typeFixed: boolean;
  readonly language: string;
  /** Saves the definition; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeLogFieldDraft) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/**
 * A log field's form: its name and type, a rating's scale, a number's unit and range, an amount's currency and range,
 * or a choice's options (renaming one keeps the items that chose it).
 */
function LifeLogFieldForm({ field, typeFixed, language, onSubmit, onCancel, t }: LifeLogFieldFormProps) {
  const [fields, setFields] = useState<LogFieldFields>(() => logFieldFields(field, language));
  const [problem, setProblem] = useState<{ on: LogFieldProblem['field'] | null; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const firstOf = useRef(new Map<LogFieldProblem['field'], HTMLElement | null>());
  const id = useId();
  const errorId = `${id}-error`;
  const set = <K extends keyof LogFieldFields>(key: K, value: LogFieldFields[K]) => setFields((current) => ({ ...current, [key]: value }));
  const invalid = (on: LogFieldProblem['field']) => (problem?.on === on ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {});
  const register = (on: LogFieldProblem['field']) => (element: HTMLElement | null) => {
    firstOf.current.set(on, element);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = logFieldDraft(fields, field?.type === 'choice' ? field.labels.map((option) => option.value) : []);
    if ('problem' in result) {
      setProblem({ on: result.problem.field, message: t(result.problem.key) });
      firstOf.current.get(result.problem.field)?.focus();
      return;
    }
    setSaving(true);
    setProblem(null);
    const error = await onSubmit(result.draft);
    setSaving(false);
    if (error) setProblem({ on: null, message: error });
  };

  const numberField = (key: 'scaleMin' | 'scaleMax' | 'minValue' | 'maxValue', label: string, group: 'scale' | 'range') => (
    <label className="life-field" htmlFor={`${id}-${key}`}>
      <span>{label}</span>
      <input
        ref={key === 'scaleMin' || key === 'minValue' ? register(group) : undefined}
        id={`${id}-${key}`}
        className="life-input"
        inputMode="decimal"
        value={fields[key]}
        onChange={(event) => set(key, event.target.value)}
        {...invalid(group)}
      />
    </label>
  );
  const { options } = fields;

  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{field ? t('lifeLogFieldEditTitle', { name: field.name }) : t('lifeLogFieldAddTitle')}</legend>
        <div className="life-form-grid">
          <label className="life-field life-field--wide" htmlFor={`${id}-name`}>
            <span>{t('lifeLogFieldName')}</span>
            <input ref={register('name')} id={`${id}-name`} className="life-input" value={fields.name} maxLength={LOG_NAME_MAX_LENGTH} placeholder={t('lifeLogFieldNamePlaceholder')} onChange={(event) => set('name', event.target.value)} required {...invalid('name')} />
          </label>
          <label className="life-field" htmlFor={`${id}-type`}>
            <span>{t('lifeLogFieldType')}</span>
            <select id={`${id}-type`} className="life-input" value={fields.type} disabled={typeFixed} onChange={(event) => set('type', event.target.value as LogFieldFields['type'])}>
              {LIFE_LOG_FIELD_TYPES.map((type) => <option key={type} value={type}>{t(LIFE_LOG_FIELD_TYPE_KEYS[type])}</option>)}
            </select>
          </label>
          {fields.type === 'rating' && <>{numberField('scaleMin', t('lifeMetricScaleMin'), 'scale')}{numberField('scaleMax', t('lifeMetricScaleMax'), 'scale')}</>}
          {(fields.type === 'number' || fields.type === 'money') && (
            <>
              <label className="life-field" htmlFor={`${id}-unit`}>
                <span>{t(fields.type === 'money' ? 'lifeLogFieldCurrency' : 'lifeMetricUnit')}</span>
                <input id={`${id}-unit`} className="life-input" value={fields.unit} maxLength={METRIC_UNIT_MAX_LENGTH} onChange={(event) => set('unit', event.target.value)} />
              </label>
              {numberField('minValue', t('lifeMetricMin'), 'range')}
              {numberField('maxValue', t('lifeMetricMax'), 'range')}
            </>
          )}
          {fields.type === 'duration' && (
            <>
              <label className="life-field" htmlFor={`${id}-duration-unit`}>
                <span>{t('lifeMetricDurationUnit')}</span>
                <select id={`${id}-duration-unit`} className="life-input" value={fields.durationUnit} disabled={typeFixed} onChange={(event) => set('durationUnit', event.target.value)}>
                  {DURATION_UNITS.map((unit) => <option key={unit} value={unit}>{t(DURATION_UNIT_KEYS[unit])}</option>)}
                </select>
              </label>
              {numberField('minValue', t('lifeMetricMin'), 'range')}
              {numberField('maxValue', t('lifeMetricMax'), 'range')}
            </>
          )}
        </div>
        {typeFixed && <p className="life-muted">{t('lifeLogFieldTypeFixed')}</p>}
        {fields.type === 'choice' && (
          <fieldset className="life-labels">
            <legend>{t('lifeMetricOptions')}</legend>
            <ol className="life-options">
              {options.map((option, index) => (
                <li key={option.key ?? `new-${index}`} className="life-label-field">
                  <span aria-hidden="true">{index + 1}</span>
                  <input
                    ref={index === 0 ? register('options') : undefined}
                    className="life-input"
                    value={option.label}
                    maxLength={METRIC_LABEL_MAX_LENGTH}
                    aria-label={t('lifeMetricOptionFor', { number: index + 1 })}
                    onChange={(event) => set('options', options.map((item, at) => (at === index ? { ...item, label: event.target.value } : item)))}
                    {...invalid('options')}
                  />
                  {options.length > CHOICE_OPTIONS.min && (
                    <button type="button" className="life-icon-button" onClick={() => set('options', options.filter((_, at) => at !== index))} aria-label={t('lifeMetricOptionRemove', { number: index + 1 })} title={t('lifeMetricOptionRemove', { number: index + 1 })}>
                      <span className="codicon codicon-close" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ol>
            {options.length < CHOICE_OPTIONS.max && (
              <button type="button" className="life-button" onClick={() => set('options', [...options, { key: null, label: '' }])}>
                <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeMetricOptionAdd')}
              </button>
            )}
          </fieldset>
        )}
        {problem && <p id={errorId} className="life-error" role="alert">{problem.message}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{field ? t('save') : t('lifeLogFieldAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeLogFieldForm;
