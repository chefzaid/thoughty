import type { SummaryGuidance } from '../../services/api/aiService';
import type { Config, Diary, Entry, TranslationFunction as TranslationFn } from '../../types';
import type { Language } from '../../utils/translations';
import { diaryAiMode } from '../../utils/diaryAi';
import EntryAudienceDialog from '../Audience/EntryAudienceDialog';
import EntryAlsoInDialog from '../EntryDiaries/EntryAlsoInDialog';
import PrintEntriesDialog from '../PrintSheet/PrintEntriesDialog';
import RereadReminderDialog from '../RereadReminder/RereadReminderDialog';
import ShareImageDialog from '../ShareImageCard/ShareImageDialog';
import AuthenticatedShareLinkDialog from '../ShareLinks/AuthenticatedShareLinkDialog';
import { formatEntryDay } from '../ShareLinks/shareLinkText';
import EntrySummaryDialog from './EntrySummaryDialog';
import MoveToDiaryDialog from './MoveToDiaryDialog';

export interface EntryCardDialogsProps {
    readonly entry: Entry;
    readonly config: Config;
    readonly diaries: readonly Diary[];
    readonly isDark: boolean;
    readonly language: Language;
    readonly shareImage: { excerpt?: string } | null;
    readonly onCloseShareImage: () => void;
    readonly audienceOpen: boolean;
    readonly onCloseAudience: () => void;
    readonly sharePrivatelyOpen: boolean;
    readonly onCloseSharePrivately: () => void;
    readonly rereadOpen: boolean;
    readonly onCloseReread: () => void;
    readonly moveOpen: boolean;
    readonly onMoveToDiary?: (entry: Entry, diaryId: number, closeAsker?: () => void) => Promise<boolean>;
    readonly onCloseMove: () => void;
    readonly alsoInOpen: boolean;
    readonly onCloseAlsoIn: () => void;
    readonly printOpen: boolean;
    readonly onClosePrint: () => void;
    readonly summaryOpen: boolean;
    readonly onSummarize?: (entry: Entry, guidance: SummaryGuidance) => Promise<string | null | undefined>;
    readonly onCloseSummary: () => void;
    readonly t: TranslationFn;
}

/**
 * Modal dialogs opened from an entry card's actions (share image, selected readers, private links,
 * reread reminder, move diary, also-in diaries, print, and AI summary).
 */
export default function EntryCardDialogs({
    entry,
    config,
    diaries,
    isDark,
    language,
    shareImage,
    onCloseShareImage,
    audienceOpen,
    onCloseAudience,
    sharePrivatelyOpen,
    onCloseSharePrivately,
    rereadOpen,
    onCloseReread,
    moveOpen,
    onMoveToDiary,
    onCloseMove,
    alsoInOpen,
    onCloseAlsoIn,
    printOpen,
    onClosePrint,
    summaryOpen,
    onSummarize,
    onCloseSummary,
    t,
}: EntryCardDialogsProps) {
    return (
        <>
            <ShareImageDialog
                isOpen={shareImage !== null}
                entry={entry}
                initialExcerpt={shareImage?.excerpt}
                checkPeople
                isDark={isDark}
                language={language}
                onClose={onCloseShareImage}
                t={t}
            />
            {audienceOpen && (
                <EntryAudienceDialog
                    entry={entry}
                    theme={config.theme ?? 'dark'}
                    language={language}
                    t={t}
                    onClose={onCloseAudience}
                />
            )}
            {sharePrivatelyOpen && (
                <AuthenticatedShareLinkDialog
                    target={{ kind: 'entry', id: entry.id }}
                    entry={entry}
                    subject={entry.title?.trim() || formatEntryDay(entry.date, language)}
                    isDark={isDark}
                    language={language}
                    onClose={onCloseSharePrivately}
                    t={t}
                />
            )}
            {rereadOpen && (
                <RereadReminderDialog
                    entry={entry}
                    isDark={isDark}
                    language={language}
                    onClose={onCloseReread}
                    t={t}
                />
            )}
            {moveOpen && onMoveToDiary && (
                <MoveToDiaryDialog
                    entry={entry}
                    diaries={diaries}
                    isDark={isDark}
                    language={language}
                    onMove={(diaryId) => onMoveToDiary(entry, diaryId, onCloseMove)}
                    onClose={onCloseMove}
                    t={t}
                />
            )}
            {alsoInOpen && (
                <EntryAlsoInDialog
                    entry={entry}
                    diaries={diaries}
                    isDark={isDark}
                    language={language}
                    onClose={onCloseAlsoIn}
                    t={t}
                />
            )}
            {printOpen && (
                <PrintEntriesDialog what="entry" entries={[entry]} config={config} onClose={onClosePrint} t={t} />
            )}
            {onSummarize && (
                <EntrySummaryDialog
                    entryId={entry.id}
                    isOpen={summaryOpen}
                    isDark={isDark}
                    lifeTracking={config.lifeTracking === true && diaryAiMode(diaries, entry.diary_id) !== 'local'}
                    onClose={onCloseSummary}
                    onSummarize={(_entryId, guidance) => onSummarize(entry, guidance)}
                    t={t}
                />
            )}
        </>
    );
}
