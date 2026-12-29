import { useId, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createAiService, type SuggestedLifeSetupArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';

const MIN_DESCRIPTION_LENGTH = 10;
const MAX_DESCRIPTION_LENGTH = 1000;

interface LifeSetupAiSuggesterProps {
  readonly language: Language;
  readonly onSuggested: (areas: readonly SuggestedLifeSetupArea[]) => void;
  readonly t: TranslationFunction;
}

/**
 * Optional AI helper on Step 1 of Life tracking setup: the writer describes their life and goals in a sentence or two,
 * AI picks matching catalogue areas/metrics/logs plus tailored custom metrics, and Step 2 lets them review and edit
 * everything before anything is created. Hidden when the `ai` feature flag is off.
 */
function LifeSetupAiSuggester({ language, onSuggested, t }: LifeSetupAiSuggesterProps) {
  const aiOn = useFeatureFlag('ai');
  const ai = useAuthenticatedService(createAiService);
  const id = useId();
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!aiOn) return null;

  const suggest = async () => {
    const trimmed = description.trim();
    if (trimmed.length < MIN_DESCRIPTION_LENGTH) {
      setError(t('lifeSetupAiTooShort'));
      return;
    }
    setLoading(true);
    setError('');
    const result = await ai.suggestLifeSetup(trimmed, language);
    setLoading(false);
    if (result.data && result.data.length > 0) {
      onSuggested(result.data);
      return;
    }
    setError(t(result.refusal ?? 'lifeSetupAiFailed'));
  };

  return (
    <div className="life-setup-area">
      <div className="life-field">
        <label htmlFor={`${id}-description`} className="life-setup-legend">
          {t('lifeSetupAiTitle')}
        </label>
        <p className="life-muted">{t('lifeSetupAiHint')}</p>
        <textarea
          id={`${id}-description`}
          className="life-input"
          rows={3}
          maxLength={MAX_DESCRIPTION_LENGTH}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            if (error) setError('');
          }}
          placeholder={t('lifeSetupAiPlaceholder')}
          disabled={loading}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>
      {error && <p id={`${id}-error`} className="life-error" role="alert">{error}</p>}
      <div className="life-form-actions">
        <button
          type="button"
          className="life-button"
          disabled={loading}
          onClick={() => void suggest()}
        >
          <span className="codicon codicon-sparkle" aria-hidden="true" />{' '}
          {t(loading ? 'lifeSetupAiSuggesting' : 'lifeSetupAiAction')}
        </button>
      </div>
    </div>
  );
}

export default LifeSetupAiSuggester;
