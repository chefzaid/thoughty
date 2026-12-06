import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { entryPermalinkPath } from '../../hooks/useAppQuickCapture';
import type { LifeCheckInReflection as Reflection } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { getBuiltInEntryTemplates } from '../../utils/entryTemplates';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { useLifeReflectionActions } from './useLifeLinks';

/** The built-in template a reflection starts from. */
export const LIFE_CHECK_IN_TEMPLATE_ID = 'builtin-life-check-in';
/** As long as an entry's text can be. */
const REFLECTION_MAX_LENGTH = 50_000;

interface LifeCheckInReflectionProps {
  readonly today: string;
  /** The reflections already written on `today`. */
  readonly reflections: readonly Reflection[];
  readonly language: Language;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly t: TranslationFunction;
}

/**
 * The end of the check-in (ADR 0029 › Counters, item links and reflections): an optional reflection, written from the
 * **Life check-in** template in the reader's language, saved as a private entry for today and kept with today's
 * check-in. Today's reflections are listed, each opening in the journal; letting one go keeps the entry.
 */
function LifeCheckInReflection({ today, reflections, language, onReport, t }: LifeCheckInReflectionProps) {
  const template = useMemo(() => getBuiltInEntryTemplates(language).find((each) => each.id === LIFE_CHECK_IN_TEMPLATE_ID), [language]);
  const actions = useLifeReflectionActions(today);
  const [text, setText] = useState<string | null>(null);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  const start = () => {
    setText(template?.content ?? '');
    setProblem('');
    requestAnimationFrame(() => textRef.current?.focus());
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = (text ?? '').trim();
    if (!trimmed) {
      setProblem(t('lifeNoteTextRequired'));
      textRef.current?.focus();
      return;
    }
    setSaving(true);
    const outcome = await actions.write(trimmed, { tags: template?.tags ?? [], format: template?.format ?? 'markdown' });
    setSaving(false);
    setProblem(outcome ? t(outcome) : '');
    if (!outcome) {
      setText(null);
      onReport(null, t('lifeReflectionSaved'));
    }
  };

  const drop = async (reflection: Reflection) => onReport(await actions.drop(reflection.id), t('lifeReflectionRemoved'));

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeReflection')}</h2>
      <p className="life-muted">{t('lifeReflectionHelp')}</p>
      {reflections.length > 0 && (
        <ul className="life-note-list">
          {reflections.map((reflection) => {
            const day = formatLifeDay(reflection.entryDate, language);
            return (
              <li key={reflection.id} className="life-note">
                <Link to={entryPermalinkPath(reflection.entryId)} className="life-note-entry">
                  <span className="privacy-text">{reflection.entryTitle ?? t('lifeNoteUntitled', { date: day })}</span>
                </Link>
                <span className="life-muted">{day}</span>
                <button type="button" className="life-button life-button--small" aria-label={t('lifeReflectionRemoveLabel', { date: day })} onClick={() => void drop(reflection)}>
                  {t('lifeNoteUnlink')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {text === null ? (
        <button type="button" className="life-button" onClick={start}>{t(reflections.length > 0 ? 'lifeReflectionWriteAnother' : 'lifeReflectionWrite')}</button>
      ) : (
        <form className="life-form life-note-form" onSubmit={(event) => void submit(event)} noValidate>
          <fieldset disabled={saving}>
            <legend className="life-form-title">{t('lifeReflectionTitle', { template: template?.name ?? '' })}</legend>
            <label className="life-field life-field--full" htmlFor={`${id}-text`}>
              <span>{t('lifeReflectionText')}</span>
              <textarea
                ref={textRef}
                id={`${id}-text`}
                className="life-input privacy-text"
                rows={10}
                value={text}
                maxLength={REFLECTION_MAX_LENGTH}
                onChange={(event) => setText(event.target.value)}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${id}-error` : `${id}-hint`}
              />
            </label>
            <p id={`${id}-hint`} className="life-muted">{t('lifeReflectionHint', { date: formatLifeDay(today, language) })}</p>
            {problem && <p id={`${id}-error`} className="life-error" role="alert">{problem}</p>}
            <div className="life-form-actions">
              <button type="submit" className="life-button life-button--primary">{t('lifeReflectionSave')}</button>
              <button type="button" className="life-button" onClick={() => setText(null)}>{t('cancel')}</button>
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}

export default LifeCheckInReflection;
