import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeMetric, LifeMetricDraft, LifeSubArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import {
  MAX_LABELLED_VALUES,
  METRIC_HELP_MAX_LENGTH,
  METRIC_LABEL_MAX_LENGTH,
  METRIC_NAME_MAX_LENGTH,
  METRIC_UNIT_MAX_LENGTH,
  metricDraft,
  metricFields,
  scaleValues,
  type MetricFields,
  type MetricProblem,
} from './lifeMetricDraft';

interface LifeMetricFormProps {
  /** The metric being edited; undefined to add one. */
  readonly metric?: LifeMetric;
  readonly subAreas: readonly LifeSubArea[];
  /** Saves the draft; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeMetricDraft) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/**
 * A metric's settings: its name, type (a rating on a scale with a label per value, or a number with a unit and an
 * optional range), how often it is tracked, its sub-area, which way is better and its help text. Once values are
 * recorded, the type and the frequency stay as they are (ADR 0029).
 */
function LifeMetricForm({ metric, subAreas, onSubmit, onCancel, t }: LifeMetricFormProps) {
  const [fields, setFields] = useState<MetricFields>(() => metricFields(metric, subAreas));
  const [problem, setProblem] = useState<(MetricProblem & { message?: string }) | null>(null);
  const [saving, setSaving] = useState(false);
  const firstFieldOf = useRef<Partial<Record<MetricProblem['field'], HTMLInputElement | null>>>({});
  const id = useId();
  const errorId = `${id}-error`;
  const fixed = (metric?.valueCount ?? 0) > 0;
  const set = <K extends keyof MetricFields>(key: K, value: MetricFields[K]) => setFields((current) => ({ ...current, [key]: value }));
  const values = fields.type === 'rating' ? scaleValues(fields) : [];
  const invalid = (field: MetricProblem['field']) => (problem?.field === field ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {});

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const checked = metricDraft(fields);
    if ('problem' in checked) {
      setProblem(checked.problem);
      firstFieldOf.current[checked.problem.field]?.focus();
      return;
    }
    setSaving(true);
    setProblem(null);
    const error = await onSubmit(checked.draft);
    setSaving(false);
    if (error) setProblem({ field: 'name', key: '', message: error });
  };

  const numberField = (key: 'scaleMin' | 'scaleMax' | 'minValue' | 'maxValue', label: string, group: MetricProblem['field']) => (
    <label className="life-field" htmlFor={`${id}-${key}`}>
      <span>{label}</span>
      <input
        ref={(element) => {
          if (key === 'scaleMin' || key === 'minValue') firstFieldOf.current[group] = element;
        }}
        id={`${id}-${key}`}
        className="life-input"
        inputMode="decimal"
        value={fields[key]}
        onChange={(event) => set(key, event.target.value)}
        {...invalid(group)}
      />
    </label>
  );

  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{metric ? t('lifeMetricEditTitle', { name: metric.name }) : t('lifeMetricAddTitle')}</legend>
        <div className="life-form-grid">
          <label className="life-field life-field--wide" htmlFor={`${id}-name`}>
            <span>{t('lifeMetricName')}</span>
            <input
              ref={(element) => { firstFieldOf.current.name = element; }}
              id={`${id}-name`}
              className="life-input"
              value={fields.name}
              maxLength={METRIC_NAME_MAX_LENGTH}
              placeholder={t('lifeMetricNamePlaceholder')}
              onChange={(event) => set('name', event.target.value)}
              required
              {...(problem?.field === 'name' && !problem.message ? invalid('name') : {})}
            />
          </label>
          <label className="life-field" htmlFor={`${id}-type`}>
            <span>{t('lifeMetricType')}</span>
            <select id={`${id}-type`} className="life-input" value={fields.type} disabled={fixed} onChange={(event) => set('type', event.target.value as MetricFields['type'])}>
              <option value="rating">{t('lifeMetricTypeRating')}</option>
              <option value="number">{t('lifeMetricTypeNumber')}</option>
            </select>
          </label>
          <label className="life-field" htmlFor={`${id}-frequency`}>
            <span>{t('lifeMetricFrequency')}</span>
            <select id={`${id}-frequency`} className="life-input" value={fields.frequency} disabled={fixed} onChange={(event) => set('frequency', event.target.value as MetricFields['frequency'])}>
              <option value="month">{t('lifeFrequencyMonth')}</option>
              <option value="year">{t('lifeFrequencyYear')}</option>
            </select>
          </label>
          {fixed && <p className="life-muted life-field--full">{t('lifeMetricFixedHelp')}</p>}
          <label className="life-field" htmlFor={`${id}-sub-area`}>
            <span>{t('lifeMetricSubArea')}</span>
            <select id={`${id}-sub-area`} className="life-input" value={fields.subAreaId} onChange={(event) => set('subAreaId', event.target.value)}>
              <option value="">{t('lifeMetricNoSubArea')}</option>
              {subAreas.map((subArea) => <option key={subArea.id} value={String(subArea.id)}>{subArea.name}</option>)}
            </select>
          </label>
          <label className="life-field" htmlFor={`${id}-direction`}>
            <span>{t('lifeMetricDirection')}</span>
            <select id={`${id}-direction`} className="life-input" value={fields.direction} onChange={(event) => set('direction', event.target.value as MetricFields['direction'])}>
              <option value="higher">{t('lifeDirectionHigher')}</option>
              <option value="lower">{t('lifeDirectionLower')}</option>
              <option value="neutral">{t('lifeDirectionNeutral')}</option>
            </select>
          </label>
          {fields.type === 'rating' ? (
            <>
              {numberField('scaleMin', t('lifeMetricScaleMin'), 'scale')}
              {numberField('scaleMax', t('lifeMetricScaleMax'), 'scale')}
            </>
          ) : (
            <>
              <label className="life-field" htmlFor={`${id}-unit`}>
                <span>{t('lifeMetricUnit')}</span>
                <input id={`${id}-unit`} className="life-input" value={fields.unit} maxLength={METRIC_UNIT_MAX_LENGTH} placeholder={t('lifeMetricUnitPlaceholder')} onChange={(event) => set('unit', event.target.value)} />
              </label>
              {numberField('minValue', t('lifeMetricMin'), 'range')}
              {numberField('maxValue', t('lifeMetricMax'), 'range')}
            </>
          )}
        </div>
        {fields.type === 'rating' && values.length > 0 && (
          <fieldset className="life-labels">
            <legend>{t('lifeMetricLabels')}</legend>
            {values.length > MAX_LABELLED_VALUES ? <p className="life-muted">{t('lifeMetricLabelsTooMany', { count: MAX_LABELLED_VALUES })}</p> : (
              <div className="life-labels-grid">
                {[...values].reverse().map((value) => (
                  <label key={value} className="life-label-field">
                    <span>{value}</span>
                    <input
                      className="life-input"
                      value={fields.labels[String(value)] ?? ''}
                      maxLength={METRIC_LABEL_MAX_LENGTH}
                      aria-label={t('lifeMetricLabelFor', { value })}
                      onChange={(event) => set('labels', { ...fields.labels, [String(value)]: event.target.value })}
                    />
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}
        <label className="life-field life-field--full" htmlFor={`${id}-help`}>
          <span>{t('lifeMetricHelpText')}</span>
          <textarea
            id={`${id}-help`}
            className="life-input privacy-text"
            rows={2}
            value={fields.helpText}
            maxLength={METRIC_HELP_MAX_LENGTH}
            placeholder={t('lifeMetricHelpTextPlaceholder')}
            onChange={(event) => set('helpText', event.target.value)}
          />
        </label>
        {problem && <p id={errorId} className="life-error" role="alert">{problem.message ?? t(problem.key)}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{metric ? t('save') : t('lifeMetricAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeMetricForm;
