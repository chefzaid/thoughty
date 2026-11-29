import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';

import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { EntryAudienceInput } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { mutedTextClass } from '../../utils/tintedText';
import type { Language } from '../../utils/translations';
import { useApprovedFollowers, useEntryAudience, useReaderLists } from './useAudienceData';

interface AudienceDialogProps {
  /** Who is chosen when it opens: a draft's choice, or null to read the saved entry's (`entryId`), or none. */
  readonly initial: EntryAudienceInput | null;
  /** The saved entry whose readers are shown when there is no draft choice. */
  readonly entryId?: number | null;
  readonly isDark: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
  /** Saves the choice; answers the error to show, or nothing once it is saved and the dialog may close. */
  readonly onSave: (audience: EntryAudienceInput) => Promise<string | null | void> | string | null | void;
  /** Offered for an entry already shared with selected people: makes it private again. */
  readonly onMakePrivate?: () => void;
  readonly onClose: () => void;
}

const toggled = (ids: readonly number[], id: number) =>
  ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id];

/**
 * "Share with selected people": the writer picks approved followers one by one and their saved lists. Only those
 * read the entry in the app; no one is told they were left out, and readers never see who else was chosen.
 */
export default function AudienceDialog({
  initial,
  entryId = null,
  isDark,
  language,
  t,
  onSave,
  onMakePrivate,
  onClose,
}: AudienceDialogProps) {
  const followers = useApprovedFollowers();
  const lists = useReaderLists();
  const saved = useEntryAudience(initial === null ? entryId : null);
  const [readerIds, setReaderIds] = useState<number[]>(initial?.readerIds ?? []);
  const [listIds, setListIds] = useState<number[]>(initial?.listIds ?? []);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLFormElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const ruleId = useId();
  const errorId = useId();

  useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: closeRef, onClose });

  // A saved entry opens with the readers it has
  const savedAudience = saved.data;
  useEffect(() => {
    if (!savedAudience) return;
    setReaderIds(savedAudience.readers.map((reader) => reader.id));
    setListIds(savedAudience.lists.map((list) => list.id));
  }, [savedAudience]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // Portaled out of the composer's form in the page, but React still bubbles the submit to it
    event.stopPropagation();
    if (saving) return;
    if (readerIds.length === 0 && listIds.length === 0) {
      setError(t('apiError_AUDIENCE_REQUIRED'));
      return;
    }
    setSaving(true);
    setError('');
    const failure = await onSave({ readerIds, listIds });
    setSaving(false);
    if (failure) {
      setError(t(failure));
      return;
    }
    onClose();
  };

  const panelClass = isDark ? 'border-gray-700 bg-gray-800 text-gray-100' : 'border-gray-200 bg-white text-gray-900';
  const lineClass = isDark ? 'border-gray-700' : 'border-gray-200';
  const secondaryButtonClass = isDark ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100';
  const choiceClass = isDark
    ? 'border-gray-600 hover:bg-gray-700 has-[:checked]:border-sky-400 has-[:checked]:bg-sky-500/15'
    : 'border-gray-300 hover:bg-gray-100 has-[:checked]:border-sky-600 has-[:checked]:bg-sky-50';
  const errorClass = isDark ? 'text-red-300' : 'text-red-700';
  const muted = mutedTextClass(isDark);
  const loading = followers.isPending || lists.isPending || saved.isFetching;

  // Portaled to the body, so no transformed ancestor in the entry list confines the overlay.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop: a pointer target only; keyboard users close with Escape or Cancel. */}
      <button type="button" className="absolute inset-0 cursor-default bg-black/60" onClick={onClose} aria-hidden="true" tabIndex={-1} />
      <form
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={ruleId}
        onSubmit={(event) => void submit(event)}
        noValidate
        className={`relative z-10 m-0 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-lg border p-0 shadow-2xl ${panelClass}`}
      >
        <header className={`border-b px-5 py-4 ${lineClass}`}>
          <h3 id={titleId} className="text-lg font-semibold">{t('audienceDialogTitle')}</h3>
          <p id={ruleId} className={`mt-2 text-sm ${muted}`}>{t('audienceDialogRule')}</p>
        </header>
        <div className="space-y-4 overflow-y-auto px-5 py-4 text-sm" aria-busy={loading}>
          {loading && <p className={muted}>{t('loading')}</p>}
          {(followers.isError || lists.isError || saved.isError) && (
            <p role="alert" className={errorClass}>{t('audienceLoadError')}</p>
          )}
          <fieldset className="m-0 space-y-2 border-0 p-0">
            <legend className="mb-1 font-medium">{t('audienceLists')}</legend>
            {lists.data?.length === 0 && <p className={muted}>{t('audienceNoLists')}</p>}
            {lists.data?.map((list) => (
              <AudienceChoice
                key={`list-${list.id}`}
                label={list.name}
                detail={pluralPhrase(t, 'readerListMemberCount', list.members.length, language)}
                checked={listIds.includes(list.id)}
                className={choiceClass}
                mutedClass={muted}
                onToggle={() => {
                  setListIds((current) => toggled(current, list.id));
                  setError('');
                }}
              />
            ))}
          </fieldset>
          <fieldset className="m-0 space-y-2 border-0 p-0" aria-describedby={error ? errorId : undefined}>
            <legend className="mb-1 font-medium">{t('audiencePeople')}</legend>
            {followers.data?.length === 0 && <p className={muted}>{t('audienceNoFollowers')}</p>}
            {followers.data?.map((follower) => (
              <AudienceChoice
                key={`reader-${follower.id}`}
                label={follower.username}
                checked={readerIds.includes(follower.id)}
                className={choiceClass}
                mutedClass={muted}
                onToggle={() => {
                  setReaderIds((current) => toggled(current, follower.id));
                  setError('');
                }}
              />
            ))}
          </fieldset>
          {error && <p id={errorId} role="alert" className={errorClass}>{error}</p>}
        </div>
        <footer className={`flex flex-wrap justify-end gap-3 border-t px-5 py-4 ${lineClass}`}>
          {onMakePrivate && (
            <button
              type="button"
              onClick={() => {
                onMakePrivate();
                onClose();
              }}
              className={`mr-auto rounded border px-4 py-2 text-sm transition-colors ${secondaryButtonClass}`}
            >
              {t('audienceMakePrivate')}
            </button>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className={`rounded border px-4 py-2 text-sm transition-colors ${secondaryButtonClass}`}
          >
            {t('cancel')}
          </button>
          <button
            type="submit"
            aria-disabled={saving}
            className="rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800 aria-disabled:cursor-wait aria-disabled:opacity-60"
          >
            {saving ? t('audienceSaving') : t('audienceSave')}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}

interface AudienceChoiceProps {
  readonly label: string;
  readonly detail?: string;
  readonly checked: boolean;
  readonly className: string;
  readonly mutedClass: string;
  readonly onToggle: () => void;
}

/** One follower or list the entry may be shared with, as a checkbox. */
function AudienceChoice({ label, detail, checked, className, mutedClass, onToggle }: AudienceChoiceProps) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${className}`}>
      <input type="checkbox" checked={checked} onChange={onToggle} className="h-4 w-4 accent-sky-600" />
      <span className="min-w-0 break-words">{label}</span>
      {detail && <span className={`ml-auto shrink-0 text-xs ${mutedClass}`}>{detail}</span>}
    </label>
  );
}
