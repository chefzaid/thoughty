import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeScale, LifeScaleDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { MAX_LABELLED_VALUES, METRIC_LABEL_MAX_LENGTH, scaleValues } from './lifeMetricDraft';

const NAME_MAX_LENGTH = 50;

interface LifeScaleFormProps {
  /** The preset being edited; undefined to add one. */
  readonly scale?: LifeScale;
  /** Saves the draft; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeScaleDraft) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/** A scale preset's fields: its name, its whole range and a word for each value (on scales of up to 11 values). */
function LifeScaleForm({ scale, onSubmit, onCancel, t }: LifeScaleFormProps) {
  const [name, setName] = useState(scale?.name ?? '');
  const [range, setRange] = useState({ scaleMin: String(scale?.minValue ?? 1), scaleMax: String(scale?.maxValue ?? 5) });
  const [labels, setLabels] = useState<Record<string, string>>(() => Object.fromEntries((scale?.labels ?? []).map((label) => [String(label.value), label.label])));
  const [problem, setProblem] = useState<{ on: 'name' | 'scale' | null; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const minRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const errorId = `${id}-error`;
  const values = scaleValues(range);
  const invalid = (on: 'name' | 'scale') => (problem?.on === on ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {});

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setProblem({ on: 'name', message: t('lifeScaleNameRequired') });
      nameRef.current?.focus();
      return;
    }
    if (values.length === 0) {
      setProblem({ on: 'scale', message: t('lifeMetricScaleInvalid') });
      minRef.current?.focus();
      return;
    }
    setSaving(true);
    setProblem(null);
    const words = values.map((value) => ({ value, label: (labels[String(value)] ?? '').trim() })).filter((label) => label.label);
    const error = await onSubmit({ name: name.trim(), minValue: values[0]!, maxValue: values.at(-1)!, labels: words });
    setSaving(false);
    if (error) setProblem({ on: null, message: error });
  };

  const bound = (key: 'scaleMin' | 'scaleMax', label: string) => (
    <label className="life-field" htmlFor={`${id}-${key}`}>
      <span>{label}</span>
      <input
        ref={key === 'scaleMin' ? minRef : undefined}
        id={`${id}-${key}`}
        className="life-input"
        inputMode="numeric"
        value={range[key]}
        onChange={(event) => setRange((current) => ({ ...current, [key]: event.target.value }))}
        {...invalid('scale')}
      />
    </label>
  );

  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{scale ? t('lifeScaleEditTitle', { name: scale.name }) : t('lifeScaleAddTitle')}</legend>
        <div className="life-form-grid">
          <label className="life-field life-field--wide" htmlFor={`${id}-name`}>
            <span>{t('lifeScaleName')}</span>
            <input
              ref={nameRef}
              id={`${id}-name`}
              className="life-input"
              value={name}
              maxLength={NAME_MAX_LENGTH}
              placeholder={t('lifeScaleNamePlaceholder')}
              onChange={(event) => setName(event.target.value)}
              required
              {...invalid('name')}
            />
          </label>
          {bound('scaleMin', t('lifeMetricScaleMin'))}
          {bound('scaleMax', t('lifeMetricScaleMax'))}
        </div>
        {values.length > 0 && (
          <fieldset className="life-labels">
            <legend>{t('lifeMetricLabels')}</legend>
            {values.length > MAX_LABELLED_VALUES ? <p className="life-muted">{t('lifeMetricLabelsTooMany', { count: MAX_LABELLED_VALUES })}</p> : (
              <div className="life-labels-grid">
                {[...values].reverse().map((value) => (
                  <label key={value} className="life-label-field">
                    <span>{value}</span>
                    <input
                      className="life-input"
                      value={labels[String(value)] ?? ''}
                      maxLength={METRIC_LABEL_MAX_LENGTH}
                      aria-label={t('lifeMetricLabelFor', { value })}
                      onChange={(event) => setLabels((current) => ({ ...current, [String(value)]: event.target.value }))}
                    />
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}
        {problem && <p id={errorId} className="life-error" role="alert">{problem.message}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{scale ? t('save') : t('lifeScaleAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeScaleForm;
