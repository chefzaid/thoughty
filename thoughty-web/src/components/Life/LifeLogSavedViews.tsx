import { useId, useState } from 'react';

import type { TranslationFunction } from '../../types';
import {
  deleteSavedLogView,
  matchesSavedLogView,
  MAX_SAVED_LOG_VIEWS,
  MAX_SAVED_LOG_VIEW_NAME,
  readSavedLogViews,
  saveNamedLogView,
  type LogViewSettings,
  type SavedLogView,
} from './lifeLogViewSettings';

interface LifeLogSavedViewsProps {
  readonly logId: number;
  readonly current: LogViewSettings & { readonly query: string };
  readonly onApply: (saved: SavedLogView) => void;
  readonly t: TranslationFunction;
}

/**
 * Named saved views for one log (view, sort, filters, grouping and search), kept in this browser: click a chip to
 * restore the whole setup at once, save the current setup under a name, or remove a saved view.
 */
function LifeLogSavedViews({ logId, current, onApply, t }: LifeLogSavedViewsProps) {
  const id = useId();
  const [views, setViews] = useState<SavedLogView[]>(() => readSavedLogViews(logId));
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('lifeLogSavedViewNameRequired'));
      return;
    }
    const exists = views.some((item) => item.name.toLowerCase() === trimmed.toLowerCase());
    if (!exists && views.length >= MAX_SAVED_LOG_VIEWS) {
      setError(t('lifeLogSavedViewLimit', { limit: MAX_SAVED_LOG_VIEWS }));
      return;
    }
    setViews(saveNamedLogView(logId, trimmed, current));
    setName('');
    setError('');
    setSaving(false);
  };

  return (
    <div className="life-log-saved-views" role="group" aria-label={t('lifeLogSavedViews')}>
      {views.map((saved) => {
        const active = matchesSavedLogView(saved, current);
        return (
          <span key={saved.id} className="life-log-saved-chip">
            <button
              type="button"
              className="life-button life-button--compact"
              aria-pressed={active}
              onClick={() => onApply(saved)}
            >
              {saved.name}
            </button>
            <button
              type="button"
              className="life-icon-button life-log-saved-remove"
              aria-label={t('lifeLogSavedViewRemove', { name: saved.name })}
              title={t('lifeDelete')}
              onClick={() => setViews(deleteSavedLogView(logId, saved.id))}
            >
              <span className="codicon codicon-close" aria-hidden="true" />
            </button>
          </span>
        );
      })}
      {saving ? (
        <span className="life-log-saved-form">
          <label htmlFor={`${id}-name`} className="sr-only">{t('lifeLogSavedViewName')}</label>
          <input
            id={`${id}-name`}
            type="text"
            className="life-input life-log-saved-input"
            value={name}
            maxLength={MAX_SAVED_LOG_VIEW_NAME}
            placeholder={t('lifeLogSavedViewPlaceholder')}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                handleSave();
              } else if (event.key === 'Escape') {
                setSaving(false);
                setError('');
              }
            }}
          />
          <button type="button" className="life-button life-button--primary life-button--compact" onClick={handleSave}>
            {t('save')}
          </button>
          <button
            type="button"
            className="life-button life-button--compact"
            onClick={() => {
              setSaving(false);
              setError('');
            }}
          >
            {t('cancel')}
          </button>
          {error && <span className="life-error" role="alert">{error}</span>}
        </span>
      ) : (
        <button
          type="button"
          className="life-button life-button--compact"
          onClick={() => {
            setSaving(true);
            setError('');
          }}
        >
          <span className="codicon codicon-bookmark" aria-hidden="true" /> {t('lifeLogSavedViewSave')}
        </button>
      )}
    </div>
  );
}

export default LifeLogSavedViews;
