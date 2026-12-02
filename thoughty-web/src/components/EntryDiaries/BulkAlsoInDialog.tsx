import { useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { BulkEntryDiariesAction } from '../../services/api';
import type { TranslationFunction as TranslationFn } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { mutedTextClass } from '../../utils/tintedText';
import { diaryLabel, isSharedDiary, type PickableDiary } from './entryDiaries';
import { useEntryDiaries } from './useEntryDiaries';

interface BulkAlsoInDialogProps {
    readonly selectedIds: readonly number[];
    readonly diaries: readonly PickableDiary[];
    readonly isDark: boolean;
    readonly language: Language;
    /** Closes the dialog; `changed` once entries were added or removed, so the selection can be cleared. */
    readonly onClose: (changed: boolean) => void;
    readonly t: TranslationFn;
}

/**
 * The bulk **Also in…** (ADR 0027): shows the selected entries in one more diary, or takes them out of it. Only the
 * writer's own entries change; those that cannot go there (written there, locked, sealed for a shared diary, in the
 * memoir) stay as they were, and the dialog says how many of each. Choosing a shared diary says first that its
 * members will see them.
 */
export default function BulkAlsoInDialog({ selectedIds, diaries, isDark, language, onClose, t }: BulkAlsoInDialogProps) {
    const choices = diaries.filter((diary) => !diary.isLocked);
    const [diaryId, setDiaryId] = useState<number | null>(null);
    const [outcome, setOutcome] = useState<string[]>([]);
    const [changed, setChanged] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const entryDiaries = useEntryDiaries();
    const dialogRef = useRef<HTMLFormElement>(null);
    const firstChoiceRef = useRef<HTMLInputElement>(null);
    const titleId = useId();
    const name = useId();
    const close = () => onClose(changed);

    useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: firstChoiceRef, onClose: close });

    const chosen = choices.find((diary) => diary.id === diaryId);

    const run = async (event: FormEvent, action: BulkEntryDiariesAction) => {
        event.preventDefault();
        event.stopPropagation();
        if (busy) return;
        if (!chosen) {
            setError(t('bulkAlsoInChooseDiary'));
            return;
        }
        setBusy(true);
        setError('');
        const result = await entryDiaries.bulk([...selectedIds], chosen.id, action);
        setBusy(false);
        if (!result.data) {
            setOutcome([]);
            setError(t(result.error ?? 'alsoInSaveFailed'));
            return;
        }
        const { affectedCount, skippedCount } = result.data;
        setChanged((before) => before || affectedCount > 0);
        setOutcome([
            pluralPhrase(t, action === 'add' ? 'bulkAlsoInAdded' : 'bulkAlsoInRemoved', affectedCount, language, { diary: diaryLabel(chosen) }),
            ...(skippedCount > 0 ? [pluralPhrase(t, 'bulkAlsoInSkipped', skippedCount, language)] : []),
        ]);
    };

    const panelClass = isDark ? 'border-gray-700 bg-gray-800 text-gray-100' : 'border-gray-200 bg-white text-gray-900';
    const lineClass = isDark ? 'border-gray-700' : 'border-gray-200';
    const secondaryButtonClass = isDark ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100';
    const choiceClass = isDark
        ? 'border-gray-600 hover:bg-gray-700 has-[:checked]:border-sky-400 has-[:checked]:bg-sky-500/15'
        : 'border-gray-300 hover:bg-gray-100 has-[:checked]:border-sky-600 has-[:checked]:bg-sky-50';
    const noticeClass = isDark ? 'border-amber-400/40 bg-amber-500/10 text-amber-100' : 'border-amber-300 bg-amber-50 text-amber-900';

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop: a pointer target only; keyboard users close with Escape or Close. */}
            <button type="button" className="absolute inset-0 cursor-default bg-black/60" onClick={close} aria-hidden="true" tabIndex={-1} />
            <form
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onSubmit={(event) => void run(event, 'add')}
                noValidate
                className={`relative z-10 m-0 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-lg border p-0 shadow-2xl ${panelClass}`}
            >
                <header className={`border-b px-5 py-4 ${lineClass}`}>
                    <h3 id={titleId} className="text-lg font-semibold">{t('bulkAlsoInTitle')}</h3>
                    <p className={`mt-1 text-sm ${mutedTextClass(isDark)}`}>{pluralPhrase(t, 'bulkSelected', selectedIds.length, language)}</p>
                </header>
                <fieldset className="m-0 min-h-0 space-y-2 overflow-y-auto border-0 px-5 py-4 text-sm">
                    <legend className="sr-only">{t('bulkAlsoInDiary')}</legend>
                    {choices.map((diary, position) => (
                        <label key={diary.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${choiceClass}`}>
                            <input
                                ref={position === 0 ? firstChoiceRef : undefined}
                                type="radio"
                                name={name}
                                checked={diaryId === diary.id}
                                onChange={() => {
                                    setDiaryId(diary.id);
                                    setError('');
                                }}
                                className="h-4 w-4 accent-sky-600"
                            />
                            {diary.color && <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: diary.color }} />}
                            <span className="min-w-0 flex-1 break-words">{diaryLabel(diary)}</span>
                            {isSharedDiary(diary) && <span className={`text-xs ${mutedTextClass(isDark)}`}>{t('alsoInSharedTag')}</span>}
                        </label>
                    ))}
                    {chosen && isSharedDiary(chosen) && (
                        <p role="status" className={`rounded-lg border px-3 py-2 ${noticeClass}`}>
                            {t('alsoInSharedWarning', { diaries: diaryLabel(chosen) })}
                        </p>
                    )}
                    <div role="status" aria-live="polite">
                        {outcome.map((line) => <p key={line}>{line}</p>)}
                    </div>
                    {error && <p role="alert" className={isDark ? 'text-red-300' : 'text-red-700'}>{error}</p>}
                </fieldset>
                <footer className={`flex flex-wrap justify-end gap-3 border-t px-5 py-4 ${lineClass}`}>
                    <button type="button" onClick={close} className={`rounded border px-4 py-2 text-sm transition-colors ${secondaryButtonClass}`}>
                        {t('close')}
                    </button>
                    <button
                        type="button"
                        onClick={(event) => void run(event, 'remove')}
                        aria-disabled={busy}
                        className={`rounded border px-4 py-2 text-sm transition-colors aria-disabled:cursor-wait aria-disabled:opacity-60 ${secondaryButtonClass}`}
                    >
                        {t('bulkAlsoInRemove')}
                    </button>
                    <button
                        type="submit"
                        aria-disabled={busy}
                        className="rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800 aria-disabled:cursor-wait aria-disabled:opacity-60"
                    >
                        {t('bulkAlsoInAdd')}
                    </button>
                </footer>
            </form>
        </div>,
        document.body,
    );
}
