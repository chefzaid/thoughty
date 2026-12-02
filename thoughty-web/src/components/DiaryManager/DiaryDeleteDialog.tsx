import { useEffect, useId, useRef, useState } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createEntryDiariesService, type DiaryDeletionChoice, type DiaryDeletionPreview } from '../../services/api';
import type { Diary, TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { pluralPhrase } from '../../utils/pluralPhrase';

interface DiaryDeleteDialogProps {
    readonly diary: Pick<Diary, 'id' | 'name'>;
    readonly theme: 'light' | 'dark';
    readonly language: Language;
    readonly onClose: () => void;
    /** Deletes the diary, with the writer's choice for their entries also in other diaries when there are any. */
    readonly onConfirm: (alsoElsewhere?: DiaryDeletionChoice) => void;
    readonly t: TranslationFunction;
}

/**
 * Asks before deleting a diary (ADR 0027). It first counts the writer's entries in it: those only in it move to the
 * default diary, as before; when some are also in other diaries, it asks whether to remove them from this diary only
 * or delete them everywhere, saying how many each choice touches, and deletes nothing until one is picked. Focus
 * starts on Cancel; Tab stays inside and Escape cancels.
 */
export default function DiaryDeleteDialog({ diary, theme, language, onClose, onConfirm, t }: DiaryDeleteDialogProps) {
    const service = useAuthenticatedService(createEntryDiariesService);
    const [preview, setPreview] = useState<DiaryDeletionPreview | 'loading' | null>('loading');
    const [choice, setChoice] = useState<DiaryDeletionChoice | null>(null);
    const [error, setError] = useState('');
    const dialogRef = useRef<HTMLDivElement>(null);
    const cancelButtonRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();
    const messageId = useId();
    const errorId = useId();

    useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: cancelButtonRef, onClose });

    // Delete may be pressed before the count arrives (Tab and Enter at once): it then waits for it
    const counting = useRef<Promise<DiaryDeletionPreview | null> | null>(null);
    useEffect(() => {
        let current = true;
        const request = service.diaryDeletion(diary.id).then((result) => result.data);
        counting.current = request;
        void request.then((data) => {
            if (current) setPreview(data);
        });
        return () => {
            current = false;
        };
    }, [diary.id, service]);

    const isLight = theme === 'light';
    const counted = preview !== 'loading' && preview !== null ? preview : null;
    const asks = (counted?.alsoElsewhere ?? 0) > 0;
    const count = (key: string, value: number) => pluralPhrase(t, key, value, language, { name: diary.name });

    const confirm = async () => {
        const known = preview === 'loading' ? await counting.current : preview;
        const mustChoose = (known?.alsoElsewhere ?? 0) > 0;
        if (mustChoose && !choice) {
            setError(t('deleteDiaryChoiceRequired'));
            return;
        }
        onConfirm(mustChoose && choice ? choice : undefined);
    };

    const mutedClass = isLight ? 'text-gray-600' : 'text-gray-400';
    const choiceClass = isLight
        ? 'border-gray-300 hover:bg-gray-100 has-[:checked]:border-red-600 has-[:checked]:bg-red-50'
        : 'border-gray-600 hover:bg-gray-700 has-[:checked]:border-red-400 has-[:checked]:bg-red-500/15';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop: a pointer target only; keyboard users cancel with Escape or the Cancel button. */}
            <button type="button" className="absolute inset-0 bg-black/50 backdrop-blur-sm cursor-default" onClick={onClose} aria-hidden="true" tabIndex={-1} />
            <div
                ref={dialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={messageId}
                aria-busy={preview === 'loading'}
                className={`relative z-10 mx-4 w-full max-w-md rounded-xl border p-6 shadow-2xl ${isLight ? 'bg-white border-gray-200 text-gray-900' : 'bg-gray-800 border-gray-700 text-gray-100'}`}
            >
                <h3 id={titleId} className="mb-3 text-lg font-semibold">{t('deleteDiary')}</h3>
                <div id={messageId} className={`mb-4 space-y-2 ${mutedClass}`}>
                    <p>{t(asks ? 'deleteDiaryNamed' : 'deleteDiaryMessage', { name: diary.name })}</p>
                    {preview === 'loading' && <p role="status">{t('deleteDiaryCounting')}</p>}
                    {asks && counted && (
                        <>
                            <p>{count('deleteDiaryAlsoElsewhere', counted.alsoElsewhere)}</p>
                            {counted.onlyHere > 0 && <p>{count('deleteDiaryOnlyHere', counted.onlyHere)}</p>}
                        </>
                    )}
                </div>
                {asks && counted && (
                    <fieldset className="mb-4 space-y-2 border-0 p-0 text-sm" aria-describedby={error ? errorId : undefined}>
                        <legend className="mb-2 font-medium">{t('deleteDiaryChoices')}</legend>
                        {(['keep', 'delete'] as const).map((option) => (
                            <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 transition-colors ${choiceClass}`}>
                                <input
                                    type="radio"
                                    name={`${titleId}-choice`}
                                    checked={choice === option}
                                    onChange={() => {
                                        setChoice(option);
                                        setError('');
                                    }}
                                    className="mt-0.5 h-4 w-4 accent-red-600"
                                />
                                <span>{count(option === 'keep' ? 'deleteDiaryKeep' : 'deleteDiaryEverywhere', counted.alsoElsewhere)}</span>
                            </label>
                        ))}
                        {error && <p id={errorId} role="alert" className={isLight ? 'text-red-700' : 'text-red-300'}>{error}</p>}
                    </fieldset>
                )}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        ref={cancelButtonRef}
                        onClick={onClose}
                        className={`rounded-lg px-4 py-2 font-medium transition-colors ${isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-700' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}`}
                    >
                        {t('cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={() => void confirm()}
                        aria-busy={preview === 'loading'}
                        className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700 aria-busy:cursor-wait"
                    >
                        {t('delete')}
                    </button>
                </div>
            </div>
        </div>
    );
}
