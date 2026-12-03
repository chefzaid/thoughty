import { useId, useState, type KeyboardEvent } from 'react';

import type { LifeTemplateArea, LifeTemplateNewMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';

const NAME_MAX_LENGTH = 80;

interface LifeSetupOwnMetricProps {
  readonly area: LifeTemplateArea;
  /** Adds the metric, or answers the translation key of why it was not. */
  readonly onAdd: (metric: LifeTemplateNewMetric) => string | null;
  readonly t: TranslationFunction;
}

/** A metric of the writer's own for one area of the setup: a name, a 1 to 5 rating or a number, monthly or yearly. */
function LifeSetupOwnMetric({ area, onAdd, t }: LifeSetupOwnMetricProps) {
  const id = useId();
  const [name, setName] = useState('');
  const [type, setType] = useState<LifeTemplateNewMetric['type']>('rating');
  const [frequency, setFrequency] = useState<LifeTemplateNewMetric['frequency']>('month');
  const [error, setError] = useState('');
  const errorId = `${id}-error`;

  const add = () => {
    const outcome = onAdd({ name, type, frequency });
    setError(outcome ? t(outcome) : '');
    if (!outcome) setName('');
  };
  const addOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    add();
  };

  return (
    <div className="life-setup-own">
      <div className="life-setup-own-fields">
        <label className="life-field life-setup-own-name" htmlFor={`${id}-name`}>
          <span>{t('lifeSetupOwnMetricName')}</span>
          <input
            id={`${id}-name`}
            type="text"
            className="life-input"
            value={name}
            maxLength={NAME_MAX_LENGTH}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={addOnEnter}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </label>
        <label className="life-field" htmlFor={`${id}-type`}>
          <span>{t('lifeMetricType')}</span>
          <select id={`${id}-type`} className="life-input" value={type} onChange={(event) => setType(event.target.value as LifeTemplateNewMetric['type'])}>
            <option value="rating">{t('lifeSummaryRating', { range: '1–5' })}</option>
            <option value="number">{t('lifeMetricTypeNumber')}</option>
          </select>
        </label>
        <label className="life-field" htmlFor={`${id}-frequency`}>
          <span>{t('lifeMetricFrequency')}</span>
          <select id={`${id}-frequency`} className="life-input" value={frequency} onChange={(event) => setFrequency(event.target.value as LifeTemplateNewMetric['frequency'])}>
            <option value="month">{t('lifeFrequencyMonth')}</option>
            <option value="year">{t('lifeFrequencyYear')}</option>
          </select>
        </label>
        <button type="button" className="life-button" onClick={add} aria-label={t('lifeSetupOwnMetricAddNamed', { area: area.name })}>
          <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeSetupOwnMetricAdd')}
        </button>
      </div>
      {error && <p id={errorId} className="life-error" role="alert">{error}</p>}
    </div>
  );
}

export default LifeSetupOwnMetric;
