import { useEffect, useId, useRef, useState } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import {
    createEntryDiariesService,
    type DiaryDeletionChoice,
    type DiaryDeletionChoices,
    type DiaryDeletionPreview,
    type DiaryOnlyHereChoice,
} from '../../services/api';
import type { Diary, TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { pluralPhrase } from '../../utils/pluralPhrase';

interface DiaryDeleteDialogProps {
    readonly diary: Pick<Diary, 'id' | 'name'>;
    readonly theme: 'light' | 'dark';
    readonly language: Language;
    readonly onClose: () => void;
    /** Deletes the diary, with the writer's choices for their entries only in it and for those also in other diaries. */
    readonly onConfirm: (choices: Required<DiaryDeletionChoices>) => void;
    readonly t: TranslationFunction;
}

interface ChoiceGroupProps<T extends string> {
    readonly name: string;
    readonly legend: string;
    readonly options: ReadonlyArray<readonly [T, string]>;
    readonly value: T;
    readonly onChange: (value: T) => void;
    readonly isLight: boolean;
}

/** One question of the dialog: a group of radio cards, its legend saying how many entries it is about. */
function ChoiceGroup<T extends string>({ name, legend, options, value, onChange, isLight }: ChoiceGroupProps<T>) {
    const choiceClass = isLight
        ? 'border-gray-300 hover:bg-gray-100 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50'
        : 'border-gray-600 hover:bg-gray-700 has-[:checked]:border-blue-400 has-[:checked]:bg-blue-500/15';
    return (
        <fieldset className="mb-4 space-y-2 border-0 p-0 text-sm">
            <legend className="mb-2 font-medium">{legend}</legend>
            {options.map(([option, label]) => (
                <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 transition-colors ${choiceClass}`}>
                    <input
                        type="radio"
                        name={name}
                        checked={value === option}
                        onChange={() => onChange(option)}
                        className="mt-0.5 h-4 w-4 accent-blue-600"
                    />
                    <span>{label}</span>
                </label>
            ))}
        </fieldset>
    );
}

/**
 * Asks before deleting a diary (ADR 0027). It counts the writer's entries in it and asks, for each kind there is,
 * what becomes of them: those only in it move to the default diary or go to the recycle bin; those also in other
 * diaries are removed from this diary only or deleted everywhere. Each choice says how many entries it touches, and
 * starts on the one that loses nothing (move, keep), so a quick Delete keeps every entry. Focus starts on Cancel; Tab
 * stays inside and Escape cancels.
 */
export default function DiaryDeleteDialog({ diary, theme, language, onClose, onConfirm, t }: DiaryDeleteDialogProps) {
    const service = useAuthenticatedService(createEntryDiariesService);
    const [preview, setPreview] = useState<DiaryDeletionPreview | 'loading' | null>('loading');
    const [onlyHere, setOnlyHere] = useState<DiaryOnlyHereChoice>('move');
    const [alsoElsewhere, setAlsoElsewhere] = useState<DiaryDeletionChoice>('keep');
    const dialogRef = useRef<HTMLDivElement>(null);
    const cancelButtonRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();
    const messageId = useId();

    useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: cancelButtonRef, onClose });

    useEffect(() => {
        let current = true;
        void service.diaryDeletion(diary.id).then((result) => {
            if (current) setPreview(result.data);
        });
        return () => {
            current = false;
        };
    }, [diary.id, service]);

    const isLight = theme === 'light';
    const counted = preview !== 'loading' && preview !== null ? preview : null;
    const count = (key: string, value: number) => pluralPhrase(t, key, value, language, { name: diary.name });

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
                <div id={messageId} className={`mb-4 space-y-2 ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                    {/* Without the count, it says what the safe choices it sends do */}
                    <p>{t(preview === null ? 'deleteDiaryMessage' : 'deleteDiaryNamed', { name: diary.name })}</p>
                    {preview === 'loading' && <p role="status">{t('deleteDiaryCounting')}</p>}
                </div>
                {counted && counted.onlyHere > 0 && (
                    <ChoiceGroup
                        name={`${titleId}-only-here`}
                        legend={count('deleteDiaryOnlyHere', counted.onlyHere)}
                        options={[['move', count('deleteDiaryMove', counted.onlyHere)], ['bin', count('deleteDiaryBin', counted.onlyHere)]]}
                        value={onlyHere}
                        onChange={setOnlyHere}
                        isLight={isLight}
                    />
                )}
                {counted && counted.alsoElsewhere > 0 && (
                    <ChoiceGroup
                        name={`${titleId}-also-elsewhere`}
                        legend={count('deleteDiaryAlsoElsewhere', counted.alsoElsewhere)}
                        options={[['keep', count('deleteDiaryKeep', counted.alsoElsewhere)], ['delete', count('deleteDiaryEverywhere', counted.alsoElsewhere)]]}
                        value={alsoElsewhere}
                        onChange={setAlsoElsewhere}
                        isLight={isLight}
                    />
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
                        onClick={() => onConfirm({ onlyHere, alsoElsewhere })}
                        className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700"
                    >
                        {t('delete')}
                    </button>
                </div>
            </div>
        </div>
    );
}
