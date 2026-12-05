import { useRef, useState } from 'react';

import type { LifeTemplateApplied } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { useLifeTemplateActions } from './useLife';

interface LifeSetupNoticeProps {
  readonly applied: LifeTemplateApplied;
  readonly onDismiss: () => void;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * What a template just added, and what it kept, with a way to take it back: undoing removes what it created while it is
 * still empty, and says how many metrics with values were kept.
 */
function LifeSetupNotice({ applied, onDismiss, language, t }: LifeSetupNoticeProps) {
  const { undo } = useLifeTemplateActions();
  const [state, setState] = useState<'applied' | 'undoing' | 'undone'>('applied');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);
  const counts = (areas: number, metrics: number) => ({
    areas: pluralPhrase(t, 'lifeSetupAreaCount', areas, language),
    metrics: pluralPhrase(t, 'lifeMetricCount', metrics, language),
  });
  const nothingCreated = applied.areaIds.length + applied.subAreaIds.length + applied.metricIds.length + applied.logIds.length === 0;

  const takeBack = async () => {
    setState('undoing');
    setError('');
    const result = await undo(applied);
    if (!result.data) {
      setState('applied');
      setError(t(result.error ?? 'lifeSetupUndoFailed'));
      return;
    }
    setState('undone');
    const kept = result.data.keptMetrics > 0 ? ` ${pluralPhrase(t, 'lifeSetupUndoneKept', result.data.keptMetrics, language)}` : '';
    const keptLogs = result.data.keptLogs > 0 ? ` ${pluralPhrase(t, 'lifeSetupUndoneKeptLogs', result.data.keptLogs, language)}` : '';
    setMessage(`${t('lifeSetupUndone')}${kept}${keptLogs}`);
    // The Undo button is gone: the focus waits on Close
    closeRef.current?.focus();
  };

  return (
    <div className="life-setup-notice">
      <div className="life-setup-notice-text" role="status">
        {state === 'undone' ? <p>{message}</p> : (
          <>
            <p>
              {t('lifeSetupDone', counts(applied.areaIds.length, applied.metricIds.length))}
              {applied.logIds.length > 0 && ` ${t('lifeSetupChosenLogs', { logs: pluralPhrase(t, 'lifeSetupLogCount', applied.logIds.length, language) })}`}
            </p>
            {applied.keptAreas + applied.keptMetrics > 0 && <p className="life-muted">{t('lifeSetupKept', counts(applied.keptAreas, applied.keptMetrics))}</p>}
          </>
        )}
      </div>
      {error && <p className="life-error" role="alert">{error}</p>}
      <div className="life-form-actions">
        {state !== 'undone' && !nothingCreated && (
          <button type="button" className="life-button" onClick={() => void takeBack()} disabled={state === 'undoing'}>
            <span className="codicon codicon-discard" aria-hidden="true" /> {t('lifeSetupUndo')}
          </button>
        )}
        <button ref={closeRef} type="button" className="life-button" onClick={onDismiss}>{t('lifeSetupDismiss')}</button>
      </div>
    </div>
  );
}

export default LifeSetupNotice;
