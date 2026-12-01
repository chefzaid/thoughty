import { useId, type ReactNode } from 'react';

import EntryContentRenderer from '../EntryContentRenderer/EntryContentRenderer';
import EntryAuthorChip from '../SharedDiaries/EntryAuthorChip';
import type { EntryAuthor, TranslationFunction } from '../../types';

interface HighlightCardProps {
    readonly entry: {
        readonly date: string;
        readonly title?: string | null;
        readonly content: string;
        readonly format?: 'plain' | 'markdown';
        readonly diary_name?: string;
        readonly diary_icon?: string;
        /** Who wrote it, for an entry of a diary shared with the reader. */
        readonly author?: EntryAuthor;
    };
    readonly formattedDate: string;
    readonly maxLength: number;
    readonly compact?: boolean;
    readonly onOpen: () => void;
    readonly children?: ReactNode;
    /** Names the writer of an entry of a shared diary; without it, the card shows no writer. */
    readonly t?: TranslationFunction;
}

/**
 * A clickable entry preview. The date button stretches over the whole card, so the preview
 * content (Markdown, links) is not nested inside a button, and the button is named by the
 * date and the preview text. An entry of a diary shared with the reader says who wrote it.
 */
function HighlightCard({ entry, formattedDate, maxLength, compact = false, onOpen, children, t }: HighlightCardProps) {
    const dateId = useId();
    const contentId = useId();

    return (
        <article className={`highlight-card clickable${compact ? ' compact' : ''}`}>
            <div className="entry-meta">
                <button
                    id={dateId}
                    type="button"
                    className="entry-date highlight-card-open"
                    aria-labelledby={`${dateId} ${contentId}`}
                    onClick={onOpen}
                >
                    {formattedDate}
                </button>
                {entry.diary_name && (
                    <span className="entry-diary">
                        {entry.diary_icon} {entry.diary_name}
                    </span>
                )}
                {t && <EntryAuthorChip entry={entry} t={t} />}
            </div>
            <div id={contentId} className="entry-content">
                {entry.title && <p className="entry-title">{entry.title}</p>}
                <div className="privacy-text">
                    <EntryContentRenderer content={entry.content} format={entry.format} maxLength={maxLength} />
                </div>
            </div>
            {children}
        </article>
    );
}

export default HighlightCard;
