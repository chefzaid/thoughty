import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeEra, LifeMetric, LifeMetricDraft, LifeScale, LifeSubArea, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import LifeDatesFields from './LifeDatesFields';
import LifeFormulaField from './LifeFormulaField';
import LifeLogFeedFields from './LifeLogFeedFields';
import LifeMetricPlanFields from './LifeMetricPlanFields';
import LifeScoreWeightField from './LifeScoreWeightField';
import LifeMetricTypeFields from './LifeMetricTypeFields';
import { FREQUENCY_KEYS, LIFE_TYPE_KEYS } from './lifeMetricSummary';
import { canRollUp, LIFE_ROLLUPS } from './lifeRollups';
import type { LifeSourceLog } from './lifeSources';
import {
  canBeScored,
  hasDirection,
  METRIC_HELP_MAX_LENGTH,
  METRIC_NAME_MAX_LENGTH,
  metricDraft,
  metricFields,
  type MetricFields,
  type MetricProblem,
} from './lifeMetricDraft';

interface LifeMetricFormProps {
  /** The metric being edited (or redefined); undefined to add one. */
  readonly metric?: LifeMetric;
  /** Redefines `metric` as a new metric that succeeds it, from a day the writer picks. */
  readonly redefine?: boolean;
  readonly subAreas: readonly LifeSubArea[];
  /** The writer's scale presets, which a rating may follow. */
  readonly scales?: readonly LifeScale[];
  /** The writer's life eras, which the metric's dates can follow. */
  readonly eras?: readonly LifeEra[];
  /** The metrics a formula reads (the area's, then other areas' named after them), and their values for its preview. */
  readonly metrics?: readonly LifeMetric[];
  /** Every log of the writer's, which a log metric reads. */
  readonly logs?: readonly LifeSourceLog[];
  readonly values?: ReadonlyMap<string, LifeValue>;
  readonly language?: Language;
  /** Saves the draft (with the day a redefinition starts); resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeMetricDraft, startsOn?: string) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

const TYPES = Object.keys(LIFE_TYPE_KEYS) as MetricFields['type'][];
const FREQUENCIES = Object.keys(FREQUENCY_KEYS) as MetricFields['frequency'][];
/** The types that work their values out, which the check-in never asks for, with why. */
const NO_CHECK_IN: Partial<Record<MetricFields['type'], string>> = { counter: 'lifeCounterNoCheckIn', formula: 'lifeFormulaNoCheckIn', log: 'lifeLogFeedNoCheckIn', mood: 'lifeMoodNoCheckIn' };

/**
 * A metric's settings: its name, type (a rating, a number, a duration, yes or no, a choice, how often, a trend, a text
 * or a counter of entries) with what the type needs, how often it is tracked (each day, week, month, quarter or year), its sub-area,
 * which way is better, its help text and when it is tracked; a rating may follow one of the writer's scale presets.
 * Once values are recorded, the type, the frequency and a duration's unit stay as they are (ADR 0029): redefining the
 * metric makes a new one that succeeds it from a chosen day, with every field open again. A formula is calculated from
 * other metrics of any area (ADR 0031), its formula checked and previewed as it is typed; a log metric adds up a log of
 * any area; a daily or weekly metric may roll up into months and years.
 */
function LifeMetricForm({ metric, redefine = false, subAreas, scales = [], eras = [], metrics = [], logs = [], values, language = 'en', onSubmit, onCancel, t }: LifeMetricFormProps) {
  const [fields, setFields] = useState<MetricFields>(() => metricFields(metric, subAreas, metrics));
  const [startsOn, setStartsOn] = useState(() => `${writersToday().slice(0, 7)}-01`);
  const [problem, setProblem] = useState<(MetricProblem & { message?: string }) | null>(null);
  const self = redefine ? null : (metric?.id ?? null);
  const [saving, setSaving] = useState(false);
  const firstFieldOf = useRef<Partial<Record<MetricProblem['field'], HTMLInputElement | HTMLSelectElement | null>>>({});
  const id = useId();
  const errorId = `${id}-error`;
  const fixed = !redefine && (metric?.valueCount ?? 0) > 0;
  const preset = fields.type === 'rating' ? scales.find((scale) => String(scale.id) === fields.scaleId) : undefined;
  const set = <K extends keyof MetricFields>(key: K, value: MetricFields[K]) => setFields((current) => ({ ...current, [key]: value }));
  const invalid = (field: MetricProblem['field']) => (problem?.field === field ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {});

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const known = metric?.type === 'choice' ? metric.labels.map((option) => option.value) : [];
    const moodLabels = [1, 2, 3, 4, 5].map((value) => ({ value, label: t(`moodLevel${value}`) }));
    const checked = metricDraft(fields, known, scales, { metrics, self }, moodLabels);
    if ('problem' in checked) {
      setProblem(checked.problem);
      firstFieldOf.current[checked.problem.field]?.focus();
      return;
    }
    if (redefine && !startsOn) {
      setProblem({ field: 'dates', key: 'lifeRedefineFromRequired' });
      firstFieldOf.current.dates?.focus();
      return;
    }
    setSaving(true);
    setProblem(null);
    const error = redefine ? await onSubmit(checked.draft, startsOn) : await onSubmit(checked.draft);
    setSaving(false);
    if (error) setProblem({ field: 'name', key: '', message: error });
  };

  let title = t('lifeMetricAddTitle');
  if (metric) title = t(redefine ? 'lifeRedefineNamed' : 'lifeMetricEditTitle', { name: metric.name });
  let submitLabel = t('lifeMetricAdd');
  if (metric) submitLabel = redefine ? t('lifeRedefine') : t('save');

  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{title}</legend>
        {redefine && metric && <p className="life-muted">{t('lifeRedefineHelp', { name: metric.name })}</p>}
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
          {fields.type === 'rating' && scales.length > 0 && (
            <label className="life-field" htmlFor={`${id}-scale`}>
              <span>{t('lifeMetricScale')}</span>
              <select id={`${id}-scale`} className="life-input" value={fields.scaleId} onChange={(event) => set('scaleId', event.target.value)}>
                <option value="">{t('lifeMetricOwnScale')}</option>
                {scales.map((scale) => (
                  <option key={scale.id} value={String(scale.id)}>{t('lifeMetricScaleOption', { name: scale.name, min: scale.minValue, max: scale.maxValue })}</option>
                ))}
              </select>
            </label>
          )}
          {canRollUp(fields) && (
            <label className="life-field" htmlFor={`${id}-rollup`}>
              <span>{t('lifeMetricRollup')}</span>
              <select id={`${id}-rollup`} className="life-input" value={fields.rollup} aria-describedby={`${id}-rollup-help`} onChange={(event) => set('rollup', event.target.value)}>
                <option value="">{t('lifeRollupNone')}</option>
                {LIFE_ROLLUPS.map((rollup) => <option key={rollup} value={rollup}>{t(`lifeRollup_${rollup}`)}</option>)}
              </select>
            </label>
          )}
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
          preset={preset}
          fixed={fixed}
          set={set}
          invalid={invalid}
          register={(field, element) => { firstFieldOf.current[field] = element; }}
          t={t}
        />
        {canRollUp(fields) && <p id={`${id}-rollup-help`} className="life-muted">{t('lifeRollupHelp')}</p>}
        {fields.type === 'log' && (
          <LifeLogFeedFields
            id={id}
            fields={fields}
            logs={logs}
            set={set}
            invalid={invalid('log')}
            register={(element) => { firstFieldOf.current.log = element; }}
            t={t}
          />
        )}
        {fields.type === 'formula' && (
          <LifeFormulaField
            id={id}
            value={fields.formula}
            onChange={(formula) => set('formula', formula)}
            metrics={metrics}
            self={self}
            frequency={fields.frequency}
            unit={fields.unit.trim()}
            values={values}
            invalid={problem?.field === 'formula'}
            register={(element) => { firstFieldOf.current.formula = element; }}
            language={language}
            t={t}
          />
        )}
        <LifeMetricPlanFields
          id={id}
          fields={fields}
          language={language}
          set={set}
          invalid={invalid('target')}
          register={(element) => { firstFieldOf.current.target = element; }}
          t={t}
        />
        {canBeScored(fields) && <LifeScoreWeightField id={id} of="metric" value={fields.scoreWeight} onChange={(weight) => set('scoreWeight', weight)} t={t} />}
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
        {NO_CHECK_IN[fields.type] ? <p className="life-muted">{t(NO_CHECK_IN[fields.type]!)}</p> : (
          <label className="life-check life-field--full">
            <input type="checkbox" checked={fields.checkIn} onChange={(event) => set('checkIn', event.target.checked)} />
            <span>{t('lifeMetricCheckIn')}</span>
          </label>
        )}
        {redefine ? (
          <label className="life-field" htmlFor={`${id}-from`}>
            <span>{t('lifeRedefineFrom')}</span>
            <input
              ref={(element) => { firstFieldOf.current.dates = element; }}
              id={`${id}-from`}
              type="date"
              className="life-input"
              min="1900-01-01"
              max="2100-12-31"
              value={startsOn}
              onChange={(event) => setStartsOn(event.target.value)}
              required
              {...invalid('dates')}
            />
          </label>
        ) : (
          <LifeDatesFields id={`${id}-dates`} fields={fields.dates} onChange={(dates) => set('dates', dates)} eras={eras} errorId={problem?.field === 'dates' ? errorId : undefined} t={t} />
        )}
        {problem && problem.field !== 'formula' && <p id={errorId} className="life-error" role="alert">{problem.message ?? t(problem.key, problem.params)}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{submitLabel}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeMetricForm;
