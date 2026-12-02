import { useState } from 'react';
import type { TranslationFunction as TranslationFn } from '../../types';
import type { PickableDiary } from './entryDiaries';
import type { Language } from '../../utils/translations';
import { pluralPhrase } from '../../utils/pluralPhrase';
import AlsoInDialog from './AlsoInDialog';

interface ComposerAlsoInProps {
    /** The diary the new entry is written in: the one shown, or the default diary with all diaries shown. */
    readonly homeDiaryId: number | null;
    readonly diaries: readonly PickableDiary[];
    readonly selected: number[];
    readonly onChange: (diaryIds: number[]) => void;
    /** Whether the draft is sealed as a time capsule, which keeps it out of shared diaries. */
    readonly sealed: boolean;
    readonly theme: 'light' | 'dark';
    readonly language: Language;
    readonly t: TranslationFn;
}

/**
 * The composer's **Also in…** (ADR 0027): picks other diaries the new entry is shown in besides the one it is written
 * in, saved with it. The button says how many are picked; it is offered only when there is another diary.
 */
export default function ComposerAlsoIn({ homeDiaryId, diaries, selected, onChange, sealed, theme, language, t }: ComposerAlsoInProps) {
    const [open, setOpen] = useState(false);
    const others = selected.filter((id) => id !== homeDiaryId);
    if (!diaries.some((diary) => diary.id !== homeDiaryId)) return null;
    const isDark = theme !== 'light';
    const buttonClass = isDark
        ? 'border-gray-600 text-gray-200 hover:bg-gray-700'
        : 'border-gray-300 text-gray-700 hover:bg-gray-100';
    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${buttonClass}`}
            >
                <span className="codicon codicon-library" aria-hidden="true" />
                {others.length > 0 ? pluralPhrase(t, 'alsoInComposer', others.length, language) : t('alsoInAction')}
            </button>
            {open && (
                <AlsoInDialog
                    entry={{ diary_id: homeDiaryId, also_in: others, sealed_until: sealed ? 'sealed' : null }}
                    homeDiaryId={homeDiaryId}
                    diaries={diaries}
                    isDark={isDark}
                    onSave={(diaryIds) => {
                        onChange(diaryIds);
                        return Promise.resolve(null);
                    }}
                    onClose={() => setOpen(false)}
                    t={t}
                />
            )}
        </>
    );
}
