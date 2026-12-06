import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import type { TranslationFunction } from '../../types';

/** As long as an entry's text can be. */
const NOTE_MAX_LENGTH = 50_000;

interface LifeNoteFormProps {
  /** What the note is about, as its legend: Note on Happiness, March 2026. */
  readonly legend: string;
  /** Fields before the text (which metric and period), when the note's value is chosen here. */
  readonly children?: ReactNode;
  /** Saves the text as an entry linked to the value; resolves to the translation key of why it could not, or null. */
  readonly onSave: (text: string) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/**
 * A note on a value: a few words saved as a private journal entry for the writer's day, linked to the value. The text
 * stays when the save fails, with why.
 */
function LifeNoteForm({ legend, children, onSave, onCancel, t }: LifeNoteFormProps) {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setProblem(t('lifeNoteTextRequired'));
      textRef.current?.focus();
      return;
    }
    setSaving(true);
    const outcome = await onSave(trimmed);
    setSaving(false);
    setProblem(outcome ? t(outcome) : '');
  };

  return (
    <form className="life-form life-note-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{legend}</legend>
        {children}
        <label className="life-field life-field--full" htmlFor={`${id}-text`}>
          <span>{t('lifeNoteText')}</span>
          <textarea
            ref={textRef}
            id={`${id}-text`}
            className="life-input privacy-text"
            rows={3}
            value={text}
            maxLength={NOTE_MAX_LENGTH}
            placeholder={t('lifeNoteTextPlaceholder')}
            onChange={(event) => setText(event.target.value)}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? `${id}-error` : `${id}-hint`}
          />
        </label>
        <p id={`${id}-hint`} className="life-muted">{t('lifeNoteHint')}</p>
        {problem && <p id={`${id}-error`} className="life-error" role="alert">{problem}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{t('lifeNoteSave')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeNoteForm;
