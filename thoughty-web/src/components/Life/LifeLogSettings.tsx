import { useState } from 'react';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import type { LifeLog, LifeLogField, LifeLogFieldDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';
import LifeLogFieldForm from './LifeLogFieldForm';
import LifeLogForm from './LifeLogForm';
import { LIFE_LOG_FIELD_TYPE_KEYS } from './lifeLogs';
import type { LifeLogActions } from './useLifeLogs';

interface LifeLogSettingsProps {
  readonly log: LifeLog;
  /** The most fields a log holds. */
  readonly fieldLimit: number;
  readonly actions: LifeLogActions;
  readonly language: string;
  /** Says what was done, or why it was not (a translation key). */
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly onClose: () => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/** A log's settings: its name and emoji, and its fields, added, changed and deleted one at a time. */
function LifeLogSettings({ log, fieldLimit, actions, language, onReport, onClose, theme, t }: LifeLogSettingsProps) {
  const [form, setForm] = useState<'add' | number | null>(log.fields.length === 0 ? 'add' : null);
  const [pendingDelete, setPendingDelete] = useState<LifeLogField | null>(null);
  const isFull = log.fields.length >= fieldLimit;

  const saveField = async (draft: LifeLogFieldDraft, field?: LifeLogField): Promise<string | null> => {
    const outcome = field ? await actions.updateField(log.id, field.id, draft) : await actions.createField(log.id, draft);
    if (outcome) return t(outcome);
    setForm(null);
    onReport(null, t(field ? 'lifeLogFieldSaved' : 'lifeLogFieldAdded', { name: draft.name }));
    return null;
  };

  return (
    <div className="life-log-settings">
      <LifeLogForm
        log={log}
        onSubmit={async (draft) => {
          const outcome = await actions.updateLog(log.id, draft);
          if (outcome) return t(outcome);
          onReport(null, t('lifeLogSaved', { name: draft.name }));
          return null;
        }}
        onCancel={onClose}
        t={t}
      />
      <h4 className="life-group-title">{t('lifeLogFields')}</h4>
      {log.fields.length === 0 && form !== 'add' && <p className="life-empty">{t('lifeLogFieldsEmpty')}</p>}
      <ul className="life-list">
        {log.fields.map((field) => (
          <li key={field.id}>
            {form === field.id ? (
              <LifeLogFieldForm field={field} typeFixed={log.itemCount > 0} language={language} onSubmit={(draft) => saveField(draft, field)} onCancel={() => setForm(null)} t={t} />
            ) : (
              <div className="life-metric">
                <div className="life-card-text">
                  <p className="life-metric-name">{field.name}</p>
                  <p className="life-muted">
                    {t(LIFE_LOG_FIELD_TYPE_KEYS[field.type])}
                    {field.unit && ` · ${field.unit}`}
                    {field.type === 'choice' && ` · ${field.labels.map((option) => option.label).join(' · ')}`}
                  </p>
                </div>
                <div className="life-card-actions">
                  <button type="button" className="life-icon-button" onClick={() => setForm(field.id)} aria-label={t('lifeEditNamed', { name: field.name })} title={t('lifeEdit')}>
                    <span className="codicon codicon-edit" aria-hidden="true" />
                  </button>
                  <button type="button" className="life-icon-button life-danger" onClick={() => setPendingDelete(field)} aria-label={t('lifeDeleteNamed', { name: field.name })} title={t('lifeDelete')}>
                    <span className="codicon codicon-trash" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {form === 'add' && <LifeLogFieldForm typeFixed={false} language={language} onSubmit={(draft) => saveField(draft)} onCancel={() => setForm(null)} t={t} />}
      {form === null && (isFull ? <p className="life-muted">{t('lifeLogFieldLimit', { limit: fieldLimit })}</p> : (
        <div>
          <button type="button" className="life-button" onClick={() => setForm('add')}>
            <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeLogFieldAddTitle')}
          </button>
        </div>
      ))}
      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          const field = pendingDelete;
          setPendingDelete(null);
          if (field) void actions.deleteField(log.id, field.id).then((outcome) => onReport(outcome, t('lifeLogFieldDeleted', { name: field.name })));
        }}
        title={t('lifeLogFieldDeleteTitle', { name: pendingDelete?.name ?? '' })}
        message={t('lifeLogFieldDeleteMessage')}
        theme={theme}
        t={t}
      />
    </div>
  );
}

export default LifeLogSettings;
