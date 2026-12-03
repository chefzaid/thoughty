import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeMetric, LifeMetricDraft, LifeSubArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import LifeMetricTypeFields from './LifeMetricTypeFields';
import { FREQUENCY_KEYS, LIFE_TYPE_KEYS } from './lifeMetricSummary';
import {
  hasDirection,
  METRIC_HELP_MAX_LENGTH,
  METRIC_NAME_MAX_LENGTH,
  metricDraft,
  metricFields,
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

const TYPES = Object.keys(LIFE_TYPE_KEYS) as MetricFields['type'][];
const FREQUENCIES = Object.keys(FREQUENCY_KEYS) as MetricFields['frequency'][];

/**
 * A metric's settings: its name, type (a rating, a number, a duration, yes or no, a choice, how often, a trend or a
 * text) with what the type needs, how often it is tracked (each day, week, month, quarter or year), its sub-area,
 * which way is better and its help text. Once values are recorded, the type, the frequency and a duration's unit stay
 * as they are (ADR 0029).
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
  const invalid = (field: MetricProblem['field']) => (problem?.field === field ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {});

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const known = metric?.type === 'choice' ? metric.labels.map((option) => option.value) : [];
    const checked = metricDraft(fields, known);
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
              {TYPES.map((type) => <option key={type} value={type}>{t(LIFE_TYPE_KEYS[type])}</option>)}
            </select>
          </label>
          <label className="life-field" htmlFor={`${id}-frequency`}>
            <span>{t('lifeMetricFrequency')}</span>
            <select id={`${id}-frequency`} className="life-input" value={fields.frequency} disabled={fixed} onChange={(event) => set('frequency', event.target.value as MetricFields['frequency'])}>
              {FREQUENCIES.map((frequency) => <option key={frequency} value={frequency}>{t(FREQUENCY_KEYS[frequency])}</option>)}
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
          {hasDirection(fields.type) && (
            <label className="life-field" htmlFor={`${id}-direction`}>
              <span>{t('lifeMetricDirection')}</span>
              <select id={`${id}-direction`} className="life-input" value={fields.direction} onChange={(event) => set('direction', event.target.value as MetricFields['direction'])}>
                <option value="higher">{t('lifeDirectionHigher')}</option>
                <option value="lower">{t('lifeDirectionLower')}</option>
                <option value="neutral">{t('lifeDirectionNeutral')}</option>
              </select>
            </label>
          )}
        </div>
        <LifeMetricTypeFields
          id={id}
          fields={fields}
          fixed={fixed}
          set={set}
          invalid={invalid}
          register={(field, element) => { firstFieldOf.current[field] = element; }}
          t={t}
        />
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
