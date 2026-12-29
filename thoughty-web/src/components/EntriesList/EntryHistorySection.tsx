import type { ReactNode } from 'react';
import TagBadge from '../TagBadge/TagBadge';
import type { EntryRevision, TranslationFunction as TranslationFn } from '../../types';
import type { TagMetadataMap } from '../../utils/tagMetadata';
import type { Language } from '../../utils/translations';
import { describeMood, isMoodLevel } from '../../utils/entryMood';
import { mutedTextClass } from '../../utils/tintedText';
import { IconActionButton } from './EntryActionPrimitives';

export interface EntryHistorySectionProps {
    readonly isVisible: boolean;
    /** In a shared diary: who replaced each version. */
    readonly showEditors?: boolean;
    readonly isDark: boolean;
    readonly loadingHistory: boolean;
    readonly revisions: EntryRevision[];
    readonly tagMetadata: TagMetadataMap;
    readonly onDeleteRevision?: (entryId: number, revisionId: number) => Promise<boolean>;
    readonly onHandleDeleteRevision: (revisionId: number) => Promise<void>;
    readonly language: Language;
    readonly t: TranslationFn;
}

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
}: EntryHistorySectionProps) {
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
