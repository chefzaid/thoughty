import type { LifeScale } from '../../services/api';
import type { TranslationFunction } from '../../types';
import LifeCounterFields from './LifeCounterFields';
import { DURATION_UNIT_KEYS } from './lifeMetricSummary';
import {
  CHOICE_OPTIONS,
  DURATION_UNITS,
  MAX_LABELLED_VALUES,
  METRIC_LABEL_MAX_LENGTH,
  METRIC_UNIT_MAX_LENGTH,
  scaleValues,
  type MetricFields,
  type MetricProblem,
} from './lifeMetricDraft';
import './LifeCounters.css';
import './LifeGrids.css';

/** What a field needs to be marked invalid, when it is the one to fix. */
type InvalidProps = { 'aria-invalid'?: true; 'aria-describedby'?: string };

interface LifeMetricTypeFieldsProps {
  readonly id: string;
  readonly fields: MetricFields;
  /** The scale preset a rating follows: its scale and words are then the preset's, edited with it. */
  readonly preset?: LifeScale;
  /** The type and a duration's unit stay as they are once values are recorded. */
  readonly fixed: boolean;
  readonly set: <K extends keyof MetricFields>(key: K, value: MetricFields[K]) => void;
  readonly invalid: (field: MetricProblem['field']) => InvalidProps;
  /** Keeps the first field of each group, to focus it when it is the one to fix. */
  readonly register: (field: MetricProblem['field'], element: HTMLInputElement | HTMLSelectElement | null) => void;
  readonly t: TranslationFunction;
}

const TYPE_HELP: Partial<Record<MetricFields['type'], string>> = {
  boolean: 'lifeMetricTypeHelpBoolean',
  frequency: 'lifeMetricTypeHelpFrequency',
  trend: 'lifeMetricTypeHelpTrend',
  text: 'lifeMetricTypeHelpText',
};

/**
 * The settings that depend on a metric's type: a rating's scale and labels, a number's unit and range, a duration's
 * unit of time and range, a choice's options, what a counter counts; yes or no, how often, a trend and a text only say
 * how they are recorded.
 */
function LifeMetricTypeFields({ id, fields, preset, fixed, set, invalid, register, t }: LifeMetricTypeFieldsProps) {
  const ownScale = fields.type === 'rating' && !preset;
  // Words go with the whole values of the scale
  const values = ownScale ? scaleValues(fields).filter((value) => Number.isInteger(value)) : [];
  const help = TYPE_HELP[fields.type];

  const numberField = (key: 'scaleMin' | 'scaleMax' | 'scaleStep' | 'minValue' | 'maxValue', label: string, group: 'scale' | 'range') => (
    <label className="life-field" htmlFor={`${id}-${key}`}>
      <span>{label}</span>
      <input
        ref={(element) => {
          if (key === 'scaleMin' || key === 'minValue') register(group, element);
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

  const options = fields.options;
  const setOption = (index: number, label: string) => set('options', options.map((option, at) => (at === index ? { ...option, label } : option)));

  return (
    <>
      <div className="life-form-grid">
        {ownScale && (
          <>
            {numberField('scaleMin', t('lifeMetricScaleMin'), 'scale')}
            {numberField('scaleMax', t('lifeMetricScaleMax'), 'scale')}
            {numberField('scaleStep', t('lifeMetricScaleStep'), 'scale')}
          </>
        )}
        {(fields.type === 'number' || fields.type === 'formula' || fields.type === 'log') && (
          <label className="life-field" htmlFor={`${id}-unit`}>
            <span>{t('lifeMetricUnit')}</span>
            <input id={`${id}-unit`} className="life-input" value={fields.unit} maxLength={METRIC_UNIT_MAX_LENGTH} placeholder={t('lifeMetricUnitPlaceholder')} onChange={(event) => set('unit', event.target.value)} />
          </label>
        )}
        {fields.type === 'duration' && (
          <label className="life-field" htmlFor={`${id}-duration-unit`}>
            <span>{t('lifeMetricDurationUnit')}</span>
            <select id={`${id}-duration-unit`} className="life-input" value={fields.durationUnit} disabled={fixed} onChange={(event) => set('durationUnit', event.target.value)}>
              {DURATION_UNITS.map((unit) => <option key={unit} value={unit}>{t(DURATION_UNIT_KEYS[unit])}</option>)}
            </select>
          </label>
        )}
        {(fields.type === 'number' || fields.type === 'duration') && (
          <>
            {numberField('minValue', t('lifeMetricMin'), 'range')}
            {numberField('maxValue', t('lifeMetricMax'), 'range')}
          </>
        )}
      </div>
      {help && <p className="life-muted">{t(help)}</p>}
      {preset && (
        <p className="life-muted">
          {t('lifeMetricScaleFollows', { name: preset.name })}
          {preset.labels.length > 0 && <> {preset.labels.map((label) => `${label.value} ${label.label}`).join(' · ')}</>}
        </p>
      )}
      {ownScale && values.length > 0 && (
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
      {fields.type === 'mood' && <p className="life-muted">{t('lifeMoodHelp')}</p>}
      {fields.type === 'counter' && (
        <LifeCounterFields id={id} fields={fields} set={set} invalid={invalid('counter')} register={(element) => register('counter', element)} t={t} />
      )}
      {fields.type === 'choice' && (
        <fieldset className="life-labels">
          <legend>{t('lifeMetricOptions')}</legend>
          <ol className="life-options">
            {options.map((option, index) => (
              <li key={option.key ?? `new-${index}`} className="life-label-field">
                <span aria-hidden="true">{index + 1}</span>
                <input
                  ref={(element) => {
                    if (index === 0) register('options', element);
                  }}
                  className="life-input"
                  value={option.label}
                  maxLength={METRIC_LABEL_MAX_LENGTH}
                  aria-label={t('lifeMetricOptionFor', { number: index + 1 })}
                  onChange={(event) => setOption(index, event.target.value)}
                  {...invalid('options')}
                />
                {options.length > CHOICE_OPTIONS.min && (
                  <button
                    type="button"
                    className="life-icon-button"
                    onClick={() => set('options', options.filter((_, at) => at !== index))}
                    aria-label={t('lifeMetricOptionRemove', { number: index + 1 })}
                    title={t('lifeMetricOptionRemove', { number: index + 1 })}
                  >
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
    </>
  );
}

export default LifeMetricTypeFields;
