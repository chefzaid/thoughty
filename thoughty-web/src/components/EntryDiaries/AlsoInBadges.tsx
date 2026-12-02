import type { Entry, TranslationFunction as TranslationFn } from '../../types';
import { mutedTextClass } from '../../utils/tintedText';
import { diaryLabel, type PickableDiary } from './entryDiaries';

interface AlsoInBadgesProps {
    readonly entry: Pick<Entry, 'also_in' | 'linked' | 'author'>;
    readonly diaries: readonly PickableDiary[];
    readonly isDark: boolean;
    readonly t: TranslationFn;
}

/**
 * Under an entry's header (ADR 0027): the other diaries the writer's own entry is shown in, each in its colour, or,
 * on another member's entry shown in a shared diary by its writer, that only its writer changes it.
 */
export default function AlsoInBadges({ entry, diaries, isDark, t }: AlsoInBadgesProps) {
    if (entry.linked) {
        return (
            <p className={`text-xs ${mutedTextClass(isDark)}`} data-testid="entry-linked-note">
                {t('alsoInLinkedNote', { username: entry.author?.username ?? '' })}
            </p>
        );
    }
    const shown = (entry.also_in ?? []).flatMap((id) => diaries.find((diary) => diary.id === id) ?? []);
    if (shown.length === 0) return null;
    return (
        <p className={`flex flex-wrap items-center gap-1 text-xs ${mutedTextClass(isDark)}`} data-testid="entry-also-in">
            <span>{t('alsoInLabel')}</span>
            {shown.map((diary) => (
                <span key={diary.id} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${isDark ? 'border-gray-600' : 'border-gray-300'}`}>
                    {diary.color && <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: diary.color }} />}
                    {diaryLabel(diary)}
                </span>
            ))}
        </p>
    );
}
