import { useId, useState, type KeyboardEvent } from 'react';

import type { LifeEntryLink } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import type { CheckInField } from './lifeCheckIn';
import { metricCaption } from './lifeMetricSummary';
import LifeNoteForm from './LifeNoteForm';
import LifeNoteLinks from './LifeNoteLinks';

interface LifeCheckInFieldProps {
  readonly field: CheckInField;
  /** The period in words (December 2026), shown when the section does not say it, and always read out. */
  readonly periodText: string;
  readonly showPeriod: boolean;
  /** What the period holds as saved, in the metric's words: empty for no data. */
  readonly saved: string;
  /** The words the field takes (1 Push · 2 Pull, Yes · No), and the metric's help. */
  readonly legend: string;
  readonly takesWords: boolean;
  /** The notes written about this value. */
  readonly notes: readonly LifeEntryLink[];
  readonly language: Language;
  /** Saves the text typed; resolves to why it was refused, or null once saved. */
  readonly onSave: (text: string) => Promise<string | null>;
  /** Moves the focus to the field after this one, from Enter. */
  readonly onNext: (input: HTMLInputElement) => void;
  readonly onWriteNote: (text: string) => Promise<string | null>;
  readonly onUnlink: (link: LifeEntryLink) => void;
  readonly t: TranslationFunction;
}

/**
 * One value of the check-in, filled from the keyboard: it saves when left or on Enter, which then goes to the next value;
 * Escape puts back what was saved. A refused value stays, marked, with why. The value's notes are listed under it, and a
 * new one can be written there.
 */
function LifeCheckInField({ field, periodText, showPeriod, saved, legend, takesWords, notes, language, onSave, onNext, onWriteNote, onUnlink, t }: LifeCheckInFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const [writing, setWriting] = useState(false);
  const id = useId();
  const { area, metric } = field;
  const describedBy = [problem && `${id}-error`, legend && `${id}-legend`].filter(Boolean).join(' ') || undefined;

  const commit = async (): Promise<boolean> => {
    if (draft === null || draft === saved || saving) return problem === '';
    setSaving(true);
    const refused = await onSave(draft);
    setSaving(false);
    setProblem(refused ?? '');
    if (!refused) setDraft(null);
    return refused === null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    if (event.key === 'Enter') {
      event.preventDefault();
      void commit().then((accepted) => { if (accepted) onNext(input); });
    } else if (event.key === 'Escape' && draft !== null) {
      event.preventDefault();
      setDraft(null);
      setProblem('');
    }
  };

  const writeNote = async (text: string) => {
    const outcome = await onWriteNote(text);
    if (!outcome) setWriting(false);
    return outcome;
  };

  return (
    <div className="life-checkin-field">
      <label className="life-checkin-label" htmlFor={`${id}-input`}>
        <span className="life-checkin-metric">{metricCaption(metric, t)}</span>
        <span className="life-muted"> · {area.icon || '🧭'} {area.name}</span>
        {showPeriod ? <span className="life-checkin-period"> · {periodText}</span> : <span className="sr-only">, {periodText}</span>}
      </label>
      <div className="life-checkin-row">
        <input
          id={`${id}-input`}
          type="text"
          inputMode={takesWords ? 'text' : 'decimal'}
          autoComplete="off"
          className={`life-input life-checkin-input privacy-text${problem ? ' is-invalid' : ''}`}
          value={draft ?? saved}
          aria-invalid={problem ? true : undefined}
          aria-describedby={describedBy}
          aria-busy={saving || undefined}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void commit()}
          onKeyDown={onKeyDown}
        />
        {!writing && (
          <button type="button" className="life-button life-button--small" aria-label={t('lifeNoteAddLabel', { value: `${metric.name}, ${periodText}` })} onClick={() => setWriting(true)}>
            {t('lifeNoteAdd')}
          </button>
        )}
      </div>
      {legend && <p id={`${id}-legend`} className="life-muted life-checkin-legend">{legend}</p>}
      {problem && <p id={`${id}-error`} className="life-error" role="alert">{problem}</p>}
      {notes.length > 0 && <LifeNoteLinks links={notes} language={language} onUnlink={onUnlink} t={t} />}
      {writing && (
        <LifeNoteForm legend={t('lifeNoteOn', { value: `${metric.name}, ${periodText}` })} onSave={writeNote} onCancel={() => setWriting(false)} t={t} />
      )}
    </div>
  );
}

export default LifeCheckInField;
