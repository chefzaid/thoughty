import { isOtherMembersEntry } from '../SharedDiaries/sharedEntries';
import EntryAuthorChip from '../SharedDiaries/EntryAuthorChip';
import type { ReactNode } from 'react';
import EntryContentRenderer from '../EntryContentRenderer/EntryContentRenderer';
import HighlightedText from '../EntryContentRenderer/HighlightedText';
import AttachmentDisplay from '../AttachmentDisplay/AttachmentDisplay';
import TagBadge from '../TagBadge/TagBadge';
import type {
    Config,
    Entry,
    EntryBacklink,
    EntryRevision,
    SourceEntryInfo,
    TranslationFunction as TranslationFn,
} from '../../types';
import type { TagMetadataMap } from '../../utils/tagMetadata';
import { getEntryMetrics } from '../../utils/entryMetrics';
import { useQuietMode } from '../QuietMode/quietMode';
import { formatTimeOfDay } from '../../utils/entryTime';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { describeMood, feelingLabel, isMoodLevel, moodEmoji, moodLabelKey } from '../../utils/entryMood';
import { entryTextStyle, type EntrySpacing } from '../../types/config';
import { mutedTextClass } from '../../utils/tintedText';
import { placedAttachmentIds } from '../../utils/inlineImages';
import { isImageAttachment } from '../../utils/attachments';
import type { DiaryAiMode } from '../../utils/diaryAi';
import {
    extractDate,
    getEntryDiaryBadgeStyle,
} from './EntriesList.utils';
import { IconActionButton } from './EntryActionPrimitives';
import EntryLocationBadge from '../EntryLocation/EntryLocationBadge';
import LifeEntryLinksBadge from '../Life/LifeEntryLinksBadge';


export function EntryHistorySection({
    isVisible,
    isDark,
    loadingHistory,
    revisions,
    tagMetadata,
    onDeleteRevision,
    onHandleDeleteRevision,
    language,
    showEditors = false,
    t,
}: Readonly<{
    isVisible: boolean;
    /** In a shared diary: who replaced each version. */
    showEditors?: boolean;
    isDark: boolean;
    loadingHistory: boolean;
    revisions: EntryRevision[];
    tagMetadata: TagMetadataMap;
    onDeleteRevision?: (entryId: number, revisionId: number) => Promise<boolean>;
    onHandleDeleteRevision: (revisionId: number) => Promise<void>;
    language: Language;
    t: TranslationFn;
}>) {
    if (!isVisible) {
        return null;
    }
    const savedAt = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });

    let content: ReactNode;

    if (loadingHistory) {
        content = <p className={`text-sm ${mutedTextClass(isDark)}`}>...</p>;
    } else if (revisions.length === 0) {
        content = <p className={`text-sm ${mutedTextClass(isDark)}`}>{t('noRevisions')}</p>;
    } else {
        content = (
            <div className="space-y-3">
                {revisions.map((rev, idx) => (
                    <div
                        key={rev.id}
                        className={`p-3 rounded-lg border text-sm ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}
                    >
                        <div className="flex justify-between items-center mb-2">
                            <span className={`text-xs font-medium ${mutedTextClass(isDark)}`}>
                                {t('revision')} #{revisions.length - idx}
                                {showEditors && rev.editedBy && <span className="revision-editor"> · {t('sharedDiaryEditedBy', { username: rev.editedBy.username })}</span>}
                            </span>
                            <div className="flex items-center gap-2">
                                <span className={`text-xs ${mutedTextClass(isDark)}`}>
                                    {savedAt.format(new Date(rev.createdAt))}
                                </span>
                                {onDeleteRevision && (
                                    <IconActionButton
                                        onClick={() => void onHandleDeleteRevision(rev.id)}
                                        className="p-0.5 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                        title={t('delete')}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </IconActionButton>
                                )}
                            </div>
                        </div>
                        {(rev.title || rev.timeOfDay) && (
                            <p className={`mb-1 text-xs font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                {[rev.timeOfDay, rev.title ? t('revisionTitle', { title: rev.title }) : null].filter(Boolean).join(' · ')}
                            </p>
                        )}
                        {(isMoodLevel(rev.mood) || (rev.feelings?.length ?? 0) > 0) && (
                            <p className={`mb-1 text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                {t('revisionMood', { mood: describeMood(rev.mood, rev.feelings, t) })}
                            </p>
                        )}
                        <div className={`privacy-text whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            {rev.content}
                        </div>
                        {rev.tags.length > 0 && (
                            <div className="flex gap-1 mt-2 flex-wrap">
                                {rev.tags.map((tag) => (
                                    <TagBadge
                                        key={tag}
                                        tag={tag}
                                        metadata={tagMetadata}
                                        theme={isDark ? 'dark' : 'light'}
                                        size="xs"
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className={`mt-4 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                {t('history')}
            </h4>
            {content}
        </div>
    );
}

/** The mood as its label, with the emoji as decoration, then the feelings; nothing when none is recorded. */
export function EntryMoodBadge({
    entry,
    isDark,
    t,
}: Readonly<{ entry: Pick<Entry, 'mood' | 'feelings'>; isDark: boolean; t: TranslationFn }>) {
    const level = isMoodLevel(entry.mood) ? entry.mood : null;
    const feelings = entry.feelings ?? [];
    if (level === null && feelings.length === 0) {
        return null;
    }

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${isDark ? 'border-blue-400/30 bg-blue-500/10 text-blue-200' : 'border-blue-200 bg-blue-50 text-blue-800'}`}
            data-mood={level ?? undefined}
        >
            <span className="sr-only">{t('moodLabel')}: </span>
            {level !== null && (
                <>
                    <span aria-hidden="true">{moodEmoji(level)}</span>
                    <span>{t(moodLabelKey(level))}</span>
                </>
            )}
            {feelings.length > 0 && (
                <span className={isDark ? 'text-blue-300/90' : 'text-blue-700'}>
                    {level !== null && <span aria-hidden="true">· </span>}
                    {level !== null && <span className="sr-only">, {t('feelingsLabel')}: </span>}
                    {level === null && <span className="sr-only">{t('feelingsLabel')}: </span>}
                    {feelings.map((feeling) => feelingLabel(feeling, t)).join(', ')}
                </span>
            )}
        </span>
    );
}

export function EntryHeaderBadges({
    entry,
    showDiaryLabel,
    isDark,
    theme,
    language,
    tagMetadata,
    t,
}: Readonly<{
    entry: Entry;
    showDiaryLabel: boolean;
    isDark: boolean;
    theme: Config['theme'];
    language?: string;
    tagMetadata: TagMetadataMap;
    t: TranslationFn;
}>) {
    const timeLabel = entry.time_of_day ? formatTimeOfDay(entry.time_of_day, language) : null;

    return (
        <div className="flex gap-2 flex-wrap items-center">
            {entry.time_of_day && (
                <time
                    dateTime={entry.time_of_day}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums ${isDark ? 'border-gray-600 text-gray-300' : 'border-gray-300 text-gray-600'}`}
                    title={t('entryTimeOrderHint')}
                >
                    <span className="codicon codicon-clock" aria-hidden="true" />
                    {timeLabel}
                </time>
            )}
            <EntryMoodBadge entry={entry} isDark={isDark} t={t} />
            <EntryLocationBadge entry={entry} isDark={isDark} language={language ?? 'en'} t={t} />
            <LifeEntryLinksBadge entryId={entry.id} isDark={isDark} language={language} t={t} />
            {showDiaryLabel && entry.diary_name && (
                <span
                    className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full border font-medium"
                    style={getEntryDiaryBadgeStyle(entry, isDark)}
                >
                    <span>{entry.diary_icon || '📓'}</span>
                    <span>{entry.diary_name}</span>
                </span>
            )}
            {entry.tags.map((tag) => (
                <TagBadge
                    key={tag}
                    tag={tag}
                    metadata={tagMetadata}
                    theme={theme}
                    size="xs"
                />
            ))}
            {entry.is_archived && (
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${isDark ? 'border-sky-400/35 bg-sky-500/10 text-sky-300' : 'border-sky-300 bg-sky-50 text-sky-700'}`}>
                    {t('archived')}
                </span>
            )}
            {entry.is_pinned && (
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${isDark ? 'border-rose-400/35 bg-rose-500/10 text-rose-300' : 'border-rose-300 bg-rose-50 text-rose-700'}`}>
                    {t('pinned')} · {extractDate(entry.date)}{timeLabel ? ` · ${timeLabel}` : ''}
                </span>
            )}
        </div>
    );
}

export function EntryBodySection({
    entry,
    isDark,
    theme,
    fontColor,
    spacing,
    language,
    onNavigateToEntry,
    onToggleTask,
    searchTerm,
    backlinks,
    showHistory,
    loadingHistory,
    revisions,
    tagMetadata,
    onDeleteRevision,
    onHandleDeleteRevision,
    aiMode,
    t,
}: Readonly<{
    entry: Entry;
    isDark: boolean;
    theme: Config['theme'];
    /** The AI mode of the entry's diary, which its recordings' transcription follows. */
    aiMode: DiaryAiMode;
    fontColor?: string;
    /** The writer's line and letter spacing for the entry's text. */
    spacing: EntrySpacing;
    language: Language;
    onNavigateToEntry: (date: string, index: number, sourceEntry?: SourceEntryInfo | null, author?: string | null) => void;
    onToggleTask?: (line: number, checked: boolean) => void;
    searchTerm?: string;
    backlinks: EntryBacklink[];
    showHistory: boolean;
    loadingHistory: boolean;
    revisions: EntryRevision[];
    tagMetadata: TagMetadataMap;
    onDeleteRevision?: (entryId: number, revisionId: number) => Promise<boolean>;
    onHandleDeleteRevision: (revisionId: number) => Promise<void>;
    t: TranslationFn;
}>) {
    const readingTextStyle = entryTextStyle({ fontColor, ...spacing }, theme);
    const titleTextStyle = entryTextStyle({ fontColor, ...spacing }, theme, { title: true });
    const quiet = useQuietMode();
    const { wordCount, readingTimeMinutes } = getEntryMetrics(entry.content);
    const readingTimeLabel = readingTimeMinutes > 0
        ? t('entryReadingTimeMinutes', { minutes: readingTimeMinutes })
        : t('entryReadingTimeLessThanMinute');
    // The pictures the text places show there, not again below it
    const placed = entry.format === 'markdown' ? placedAttachmentIds(entry.content) : new Set<number>();
    const belowText = (entry.attachments ?? []).filter(
        (attachment) => !(placed.has(attachment.id) && isImageAttachment(attachment.mimetype)),
    );

    return (
        <>
            {entry.title && (
                <h3
                    className={`mb-2 text-lg font-semibold leading-snug break-words ${isDark ? 'text-gray-100' : 'text-gray-900'}`}
                    style={titleTextStyle}
                >
                    <HighlightedText text={entry.title} searchTerm={searchTerm} searchMatches={entry.search_matches} />
                </h3>
            )}
            <div
                className={`privacy-text leading-relaxed text-sm ${entry.format === 'markdown' ? '' : 'whitespace-pre-wrap'} ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                style={readingTextStyle}
            >
                <EntryContentRenderer
                    content={entry.content}
                    format={entry.format}
                    onNavigateToEntry={onNavigateToEntry}
                    sourceEntry={{
                        id: entry.id,
                        date: extractDate(entry.date),
                        index: entry.index || 1,
                        author: isOtherMembersEntry(entry) ? entry.author?.username : null,
                    }}
                    searchTerm={searchTerm}
                    searchMatches={entry.search_matches}
                    onToggleTask={onToggleTask}
                    t={t}
                    attachments={entry.attachments}
                    theme={theme}
                />
            </div>
            {/* Quiet mode leaves out the word count and the reading time it gives */}
            {!quiet && (
                <div className={`mt-3 flex flex-wrap gap-2 text-xs ${mutedTextClass(isDark)}`}>
                    <span>
                        {pluralPhrase(t, 'entryWordCount', wordCount, language)}
                    </span>
                    <span aria-hidden="true">/</span>
                    <span>{readingTimeLabel}</span>
                </div>
            )}
            <EntryBacklinksSection
                entry={entry}
                backlinks={backlinks}
                isDark={isDark}
                language={language}
                onNavigateToEntry={onNavigateToEntry}
                tagMetadata={tagMetadata}
                t={t}
            />
            {belowText.length > 0 && (
                <AttachmentDisplay
                    attachments={belowText}
                    theme={theme}
                    t={t}
                    aiMode={aiMode}
                />
            )}
            <EntryHistorySection
                isVisible={showHistory}
                isDark={isDark}
                loadingHistory={loadingHistory}
                revisions={revisions}
                tagMetadata={tagMetadata}
                onDeleteRevision={onDeleteRevision}
                onHandleDeleteRevision={onHandleDeleteRevision}
                language={language}
                showEditors={Boolean(entry.author)}
                t={t}
            />
        </>
    );
}

export function EntryBacklinksSection({
    entry,
    backlinks,
    isDark,
    language,
    onNavigateToEntry,
    tagMetadata,
    t,
}: Readonly<{
    entry: Entry;
    backlinks: EntryBacklink[];
    isDark: boolean;
    language: Language;
    onNavigateToEntry: (date: string, index: number, sourceEntry?: SourceEntryInfo | null, author?: string | null) => void;
    tagMetadata: TagMetadataMap;
    t: TranslationFn;
}>) {
    if (backlinks.length === 0) {
        return null;
    }

    const sourceEntry = {
        id: entry.id,
        date: extractDate(entry.date),
        index: entry.index || 1,
    };

    return (
        <div className={`mt-4 rounded-lg border p-3 ${isDark ? 'border-gray-700 bg-gray-900/40' : 'border-gray-200 bg-gray-50'}`}>
            <div className="mb-2 flex items-center justify-between gap-3">
                <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {t('backlinks')}
                </h4>
                <span className={`text-xs ${mutedTextClass(isDark)}`}>
                    {pluralPhrase(t, 'backlinksCount', backlinks.length, language)}
                </span>
            </div>
            <div className="space-y-2">
                {backlinks.map((backlink) => {
                    const backlinkDate = extractDate(backlink.date);
                    const backlinkIndex = backlink.index || 1;
                    return (
                        <button
                            key={backlink.id}
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation();
                                // Another member's entry is found among theirs, the reader's own among the reader's
                                onNavigateToEntry(backlinkDate, backlinkIndex, sourceEntry, backlink.author && !backlink.author.you ? backlink.author.username : null);
                            }}
                            className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${isDark ? 'border-gray-700 bg-gray-950/30 hover:border-blue-500/60 hover:bg-blue-500/10' : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50'}`}
                        >
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                                <span className={`text-xs font-mono font-semibold ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>
                                    {backlinkDate}{backlinkIndex > 1 ? ` #${backlinkIndex}` : ''}{backlink.time_of_day ? ` ${backlink.time_of_day}` : ''}
                                </span>
                                <EntryAuthorChip entry={backlink} t={t} />
                                {backlink.title && (
                                    <span className={`text-xs font-semibold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{backlink.title}</span>
                                )}
                                {backlink.diary_name && (
                                    <span className={`rounded-full px-2 py-0.5 text-[11px] ${isDark ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                                        {backlink.diary_icon ? `${backlink.diary_icon} ` : ''}{backlink.diary_name}
                                    </span>
                                )}
                                {backlink.tags.slice(0, 3).map((tag) => (
                                    <TagBadge
                                        key={tag}
                                        tag={tag}
                                        metadata={tagMetadata}
                                        theme={isDark ? 'dark' : 'light'}
                                        size="xs"
                                    />
                                ))}
                            </div>
                            <p className={`privacy-text line-clamp-2 text-xs leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                {backlink.content.length > 180 ? `${backlink.content.slice(0, 180)}...` : backlink.content}
                            </p>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export function BackToSourceButton({
    entryId,
    activeTargetId,
    sourceEntry,
    onBackToSource,
    t,
}: Readonly<{
    entryId: number;
    activeTargetId: number | null;
    sourceEntry: SourceEntryInfo | null;
    onBackToSource: () => void;
    t: TranslationFn;
}>) {
    if (activeTargetId !== entryId || !sourceEntry) {
        return null;
    }

    return (
        <button
            type="button"
            onClick={(event) => {
                event.stopPropagation();
                onBackToSource();
            }}
            className="text-xs text-blue-500 hover:text-blue-600 hover:underline mr-2 flex items-center gap-1"
            title={t('backToSource')}
        >
            <span>&larr;</span>
            <span>
                {t('backToSource')}
                {Boolean(sourceEntry.date) && Boolean(sourceEntry.index) && (
                    <span className="ml-1 opacity-75">
                        ({sourceEntry.date}{sourceEntry.index > 1 ? `--${sourceEntry.index}` : ''})
                    </span>
                )}
            </span>
        </button>
    );
}
