import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeLog } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { LOG_ICON_MAX_LENGTH, LOG_NAME_MAX_LENGTH } from './lifeLogFieldDraft';

interface LifeLogFormProps {
  /** The log being renamed; undefined to add one. */
  readonly log?: LifeLog;
  /** Saves the name and icon; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: { name: string; icon: string | null }) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/** A log's name and emoji; its fields are added and changed in its settings. */
function LifeLogForm({ log, onSubmit, onCancel, t }: LifeLogFormProps) {
  const [name, setName] = useState(log?.name ?? '');
  const [icon, setIcon] = useState(log?.icon ?? '');
  const [problem, setProblem] = useState<{ onName: boolean; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const errorId = `${id}-error`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setProblem({ onName: true, message: t('lifeLogNameRequired') });
      nameRef.current?.focus();
      return;
    }
    setSaving(true);
    setProblem(null);
    const error = await onSubmit({ name: name.trim(), icon: icon.trim() || null });
    setSaving(false);
    if (error) setProblem({ onName: false, message: error });
  };

  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{log ? t('lifeLogEditTitle', { name: log.name }) : t('lifeLogAddTitle')}</legend>
        <div className="life-form-grid">
          <label className="life-field life-field--wide" htmlFor={`${id}-name`}>
            <span>{t('lifeLogName')}</span>
            <input
              ref={nameRef}
              id={`${id}-name`}
              className="life-input"
              value={name}
              maxLength={LOG_NAME_MAX_LENGTH}
              placeholder={t('lifeLogNamePlaceholder')}
              onChange={(event) => setName(event.target.value)}
              required
              {...(problem?.onName ? { 'aria-invalid': true, 'aria-describedby': errorId } : {})}
            />
          </label>
          <label className="life-field" htmlFor={`${id}-icon`}>
            <span>{t('lifeLogIcon')}</span>
            <input id={`${id}-icon`} className="life-input" value={icon} maxLength={LOG_ICON_MAX_LENGTH} placeholder="🧳" onChange={(event) => setIcon(event.target.value)} />
          </label>
        </div>
        {!log && <p className="life-muted">{t('lifeLogFieldsLater')}</p>}
        {problem && <p id={errorId} className="life-error" role="alert">{problem.message}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{log ? t('save') : t('lifeLogAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeLogForm;
