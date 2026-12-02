import { useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { TranslationFunction as TranslationFn } from '../../types';
import { mutedTextClass } from '../../utils/tintedText';
import { diaryLabel, diaryTakesEntry, ENTRY_EXTRA_DIARY_LIMIT, isSharedDiary, type PickableDiary, type ShownEntry } from './entryDiaries';
import HelpArticleLink from '../HelpCentre/HelpArticleLink';

interface AlsoInDialogProps {
    /** The entry, or the composer's draft: its home and what decides where else it may go. */
    readonly entry: ShownEntry;
    /** The entry's home, which is named and left out of the choices. */
    readonly homeDiaryId: number | null;
    /** The writer's diaries and those shared with them. */
    readonly diaries: readonly PickableDiary[];
    /** A line saying which entry this is (its day and title), when there is one. */
    readonly subject?: string;
    readonly isDark: boolean;
    /** Saves the choice; resolves an error key to show, or null once saved (the dialog then closes). */
    readonly onSave: (diaryIds: number[]) => Promise<string | null>;
    readonly onClose: () => void;
    readonly t: TranslationFn;
}

/**
 * Chooses the other diaries an entry is shown in besides its home (ADR 0027). The home is named, with what it keeps
 * deciding; a locked diary, or a shared one for a locked or sealed entry, cannot be ticked; ticking a shared diary
 * says, before anything is saved, that its members will see the entry. Focus starts on the first choice; Tab stays
 * inside and Escape closes it, as in every modal dialog.
 */
export default function AlsoInDialog({ entry, homeDiaryId, diaries, subject, isDark, onSave, onClose, t }: AlsoInDialogProps) {
    const home = diaries.find((diary) => diary.id === homeDiaryId);
    const choices = diaries.filter((diary) => diary.id !== homeDiaryId);
    const initial = entry.also_in ?? [];
    const [selected, setSelected] = useState<number[]>(() => choices.filter((diary) => initial.includes(diary.id)).map((diary) => diary.id));
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const dialogRef = useRef<HTMLFormElement>(null);
    const firstChoiceRef = useRef<HTMLInputElement>(null);
    const titleId = useId();
    const errorId = useId();
    const warningId = useId();

    useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: firstChoiceRef, onClose });

    // Newly shown to other writers: said before the choice is saved
    const newlyShared = choices.filter((diary) => selected.includes(diary.id) && !initial.includes(diary.id) && isSharedDiary(diary));
    const lockedOut = Boolean(entry.is_locked || entry.sealed_until) && choices.some(isSharedDiary);

    const toggle = (diaryId: number) => {
        setError('');
        setSelected((current) => (current.includes(diaryId) ? current.filter((id) => id !== diaryId) : [...current, diaryId]));
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        // Portaled out of the page, but its events still reach the composer's own form through React's tree
        event.stopPropagation();
        if (saving) return;
        if (selected.length > ENTRY_EXTRA_DIARY_LIMIT) {
            setError(t('alsoInTooMany'));
            return;
        }
        setSaving(true);
        const failed = await onSave(selected);
        if (failed === null) {
            onClose();
            return;
        }
        setSaving(false);
        setError(t(failed));
    };

    const panelClass = isDark ? 'border-gray-700 bg-gray-800 text-gray-100' : 'border-gray-200 bg-white text-gray-900';
    const lineClass = isDark ? 'border-gray-700' : 'border-gray-200';
    const secondaryButtonClass = isDark ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100';
    const choiceClass = isDark
        ? 'border-gray-600 hover:bg-gray-700 has-[:checked]:border-sky-400 has-[:checked]:bg-sky-500/15 has-[:disabled]:opacity-60'
        : 'border-gray-300 hover:bg-gray-100 has-[:checked]:border-sky-600 has-[:checked]:bg-sky-50 has-[:disabled]:opacity-60';
    const noticeClass = isDark ? 'border-amber-400/40 bg-amber-500/10 text-amber-100' : 'border-amber-300 bg-amber-50 text-amber-900';
    const errorClass = isDark ? 'text-red-300' : 'text-red-700';
    const describedBy = [newlyShared.length > 0 ? warningId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;

    // Portaled to the body, so no transformed ancestor in the entry list puts a later card over the overlay
    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop: a pointer target only; keyboard users close with Escape or Cancel. */}
            <button type="button" className="absolute inset-0 cursor-default bg-black/60" onClick={onClose} aria-hidden="true" tabIndex={-1} />
            <form
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onSubmit={(event) => void submit(event)}
                noValidate
                className={`relative z-10 m-0 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-lg border p-0 shadow-2xl ${panelClass}`}
            >
                <header className={`border-b px-5 py-4 ${lineClass}`}>
                    <h3 id={titleId} className="text-lg font-semibold">{t('alsoInTitle')}</h3>
                    {subject && <p className={`mt-1 text-sm ${mutedTextClass(isDark)}`}>{subject}</p>}
                    {home && <p className={`mt-1 text-sm ${mutedTextClass(isDark)}`}>{t('alsoInHome', { diary: diaryLabel(home) })}</p>}
                    <p className="mt-1">
                        <HelpArticleLink category="diaries-and-tags" article="also-in-other-diaries">{t('helpLinkAlsoIn')}</HelpArticleLink>
                    </p>
                </header>
                <fieldset className="m-0 min-h-0 space-y-2 overflow-y-auto border-0 px-5 py-4 text-sm" aria-describedby={describedBy}>
                    <legend className="sr-only">{t('alsoInChoices')}</legend>
                    {choices.length === 0 && <p className={mutedTextClass(isDark)}>{t('alsoInNone')}</p>}
                    {choices.map((diary, position) => {
                        const checked = selected.includes(diary.id);
                        // A diary already chosen can always be left; a new one only when it takes the entry
                        const disabled = !checked && !diaryTakesEntry(diary, entry);
                        return (
                            <label key={diary.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${choiceClass}`}>
                                <input
                                    ref={position === 0 ? firstChoiceRef : undefined}
                                    type="checkbox"
                                    checked={checked}
                                    disabled={disabled}
                                    onChange={() => toggle(diary.id)}
                                    className="h-4 w-4 accent-sky-600"
                                />
                                {diary.color && <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: diary.color }} />}
                                <span className="min-w-0 flex-1 break-words">{diaryLabel(diary)}</span>
                                {isSharedDiary(diary) && <span className={`text-xs ${mutedTextClass(isDark)}`}>{t('alsoInSharedTag')}</span>}
                                {diary.isLocked && <span className={`text-xs ${mutedTextClass(isDark)}`}>{t('alsoInLockedDiary')}</span>}
                            </label>
                        );
                    })}
                    {lockedOut && <p className={`text-xs ${mutedTextClass(isDark)}`}>{t('alsoInLockedEntry')}</p>}
                    {newlyShared.length > 0 && (
                        <p id={warningId} role="status" className={`rounded-lg border px-3 py-2 ${noticeClass}`}>
                            {t('alsoInSharedWarning', { diaries: newlyShared.map(diaryLabel).join(', ') })}
                        </p>
                    )}
                    {error && <p id={errorId} role="alert" className={errorClass}>{error}</p>}
                </fieldset>
                <footer className={`flex justify-end gap-3 border-t px-5 py-4 ${lineClass}`}>
                    <button type="button" onClick={onClose} className={`rounded border px-4 py-2 text-sm transition-colors ${secondaryButtonClass}`}>
                        {t('cancel')}
                    </button>
                    <button
                        type="submit"
                        aria-disabled={saving}
                        className="rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800 aria-disabled:cursor-wait aria-disabled:opacity-60"
                    >
                        {t('alsoInSave')}
                    </button>
                </footer>
            </form>
        </div>,
        document.body,
    );
}
