import type { Diary, Entry, TranslationFunction as TranslationFn } from '../../types';
import type { Language } from '../../utils/translations';
import { formatEntryDay } from '../ShareLinks/shareLinkText';
import { entryDiaryId } from '../EntriesList/entryDiary';
import AlsoInDialog from './AlsoInDialog';
import { useEntryDiaries } from './useEntryDiaries';

interface EntryAlsoInDialogProps {
    readonly entry: Entry;
    readonly diaries: readonly Diary[];
    readonly isDark: boolean;
    readonly language: Language;
    readonly onClose: () => void;
    readonly t: TranslationFn;
}

/** **Also in…** from an entry's **More actions**: saves its other diaries and reloads the journal (ADR 0027). */
export default function EntryAlsoInDialog({ entry, diaries, isDark, language, onClose, t }: EntryAlsoInDialogProps) {
    const entryDiaries = useEntryDiaries();
    const subject = [formatEntryDay(entry.date, language), entry.title?.trim()].filter(Boolean).join(' · ');
    return (
        <AlsoInDialog
            entry={entry}
            homeDiaryId={entryDiaryId(entry, diaries)}
            diaries={diaries}
            subject={subject}
            isDark={isDark}
            onSave={async (diaryIds) => {
                const result = await entryDiaries.set(entry.id, diaryIds);
                return result.data ? null : (result.error ?? 'alsoInSaveFailed');
            }}
            onClose={onClose}
            t={t}
        />
    );
}
