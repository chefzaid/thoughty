import React, { Fragment, Suspense, lazy, useMemo, useState, type ComponentProps, type ComponentType } from 'react';
import type { Components } from 'react-markdown';
import MentionLink from '../People/MentionLink';
import { useMentionPeople } from '../People/PeopleContext';
import type { Person } from '../../services/api/peopleService';
import { findMentions } from '../../utils/mentions';
import { buildSearchHighlightPattern, splitSearchHighlights } from '../../utils/searchHighlight';
import { countLinesBefore, findTaskLines } from '../../utils/taskList';
import type { TranslationFunction } from '../../types';
import { InlineImageContext, type InlineImageAttachment, type InlineImageScope } from '../InlineImages/inlineImageContext';
import type { MarkdownTaskList } from './MarkdownRenderer';

/** `[[YYYY-MM-DD]]`, `[[YYYY-MM-DD#n]]`, and `[[YYYY-MM-DD#n@username]]` for another member's entry (ADR 0026). */
const BRACKET_REFERENCE_PATTERN = /\[\[(\d{4}-\d{2}-\d{2})(?:#(\d+))?(?:@([a-z0-9_-]+))?\]\]/i;
const LEGACY_REFERENCE_PATTERN = /entry\s*\((\d{4}-\d{2}-\d{2})(?:--(\d+))?\)/i;

interface SourceEntryInfo {
    id: number;
    date: string;
    index: number;
    author?: string | null;
}

interface TextContentPart {
    type: 'text';
    content?: string;
    /** Where the part starts in the content. */
    start: number;
    key: string;
}

interface ReferenceContentPart {
    type: 'reference';
    date: string;
    index: number;
    /** The writer the link names (`@username`), whose entries it numbers; else the source entry's writer. */
    author?: string;
    displayText: string;
    key: string;
}

type ContentPart = TextContentPart | ReferenceContentPart;

interface ReferenceMatch {
    matchText: string;
    date: string;
    index: number;
    author?: string;
    startIndex: number;
    endIndex: number;
}

interface EntryContentRendererProps {
    readonly content: string;
    readonly format?: 'plain' | 'markdown';
    readonly onNavigateToEntry?: (date: string, index: number, sourceEntry?: SourceEntryInfo, author?: string | null) => void;
    readonly sourceEntry?: SourceEntryInfo;
    readonly maxLength?: number;
    readonly searchTerm?: string;
    /** The words and phrases of this entry that matched the search, from the server. */
    readonly searchMatches?: readonly string[];
    /**
     * Ticks a task list item of a Markdown entry, by its line in the content (counted from 0). Without
     * it, as in the feed and other read-only views, task list items show as checkboxes that cannot change.
     */
    readonly onToggleTask?: (line: number, checked: boolean) => void;
    /** Writes the hover text of entry links, which only render as links with `onNavigateToEntry`. */
    readonly t?: TranslationFunction;
    /**
     * The entry's attachments, for the pictures its Markdown text places (with `t`). Without them, as in
     * the feed and highlights, a placed picture shows its alt text only.
     */
    readonly attachments?: readonly InlineImageAttachment[];
    /** Where a private share link serves those files, by attachment ID; without it they load with the session. */
    readonly attachmentUrl?: (attachmentId: number) => string;
    /** Loads the pictures from `attachmentUrl` at once instead of as they come into view (the print view). */
    readonly eagerImages?: boolean;
    readonly theme?: 'light' | 'dark';
}

type MarkdownRendererComponent = typeof import('./MarkdownRenderer').default;

/** The Markdown renderer once its chunk has loaded, so an entry shown after that renders it at once. */
let loadedMarkdownRenderer: MarkdownRendererComponent | undefined;

function loadMarkdownRenderer() {
    return import('./MarkdownRenderer').then((module) => {
        loadedMarkdownRenderer = module.default;
        return module;
    });
}

// react-markdown and remark-gfm are a chunk of their own. It is fetched as soon as this module loads, alongside
// the entries, rather than when the first Markdown entry renders: an entry shown as its plain text until then
// grows when its Markdown replaces it (a task list, a heading), and the journal under it jumps while the writer
// may be reaching for a button there. A failed fetch is left to the lazy component, which fetches it again.
loadMarkdownRenderer().catch(() => undefined);
const LazyMarkdownRenderer = lazy(loadMarkdownRenderer);

/** What a Markdown part shows while the renderer loads: its text, marked as about to change. */
function MarkdownFallback({ text }: Readonly<{ text: string }>) {
    return <span className="markdown-content" aria-busy="true">{text}</span>;
}

function findNextReference(content: string, startIndex: number): ReferenceMatch | null {
    const remainingContent = content.slice(startIndex);
    const bracketMatch = BRACKET_REFERENCE_PATTERN.exec(remainingContent);
    const legacyMatch = LEGACY_REFERENCE_PATTERN.exec(remainingContent);

    const match = !legacyMatch || (bracketMatch && bracketMatch.index <= legacyMatch.index)
        ? bracketMatch
        : legacyMatch;

    if (!match) {
        return null;
    }

    const [, date, rawIndex] = match;
    if (!date) {
        return null;
    }
    const author = match === bracketMatch ? match[3] : undefined;

    return {
        matchText: match[0],
        date,
        index: rawIndex ? Number.parseInt(rawIndex, 10) : 1,
        ...(author ? { author } : {}),
        startIndex: startIndex + match.index,
        endIndex: startIndex + match.index + match[0].length,
    };
}

function highlightText(text: string, key: string, pattern: RegExp | null): React.ReactNode {
    if (!pattern) return text;
    const segments = splitSearchHighlights(text, pattern);
    if (!segments.some((segment) => segment.marked)) return text;
    return (
        <>
            {segments.map((segment, i) =>
                segment.marked
                    ? <mark key={`${key}-hl-${i}`} className="search-highlight rounded-sm px-0.5">{segment.text}</mark>
                    : segment.text
            )}
        </>
    );
}

/** Plain text with its mentions of the writer's people as links, and its search matches marked. */
function linkMentions(
    text: string,
    key: string,
    pattern: RegExp | null,
    people: ReadonlyMap<string, Person>,
    title: ((person: Person) => string) | undefined,
): React.ReactNode {
    const mentions = people.size > 0 ? findMentions(text).filter((mention) => people.has(mention.handle)) : [];
    if (mentions.length === 0) return highlightText(text, key, pattern);
    const nodes: React.ReactNode[] = [];
    let at = 0;
    mentions.forEach((mention, i) => {
        const person = people.get(mention.handle) as Person;
        nodes.push(
            <Fragment key={`${key}-before-${i}`}>{highlightText(text.slice(at, mention.start), `${key}-before-${i}`, pattern)}</Fragment>,
            <MentionLink key={`${key}-mention-${i}`} personId={person.id} title={title?.(person)}>
                {highlightText(text.slice(mention.start, mention.end), `${key}-mention-${i}`, pattern)}
            </MentionLink>,
        );
        at = mention.end;
    });
    nodes.push(<Fragment key={`${key}-rest`}>{highlightText(text.slice(at), `${key}-rest`, pattern)}</Fragment>);
    return <>{nodes}</>;
}

function highlightChildren(children: React.ReactNode, keyPrefix: string, pattern: RegExp): React.ReactNode {
    return React.Children.map(children, (child, i) => {
        if (typeof child === 'string') {
            return highlightText(child, `${keyPrefix}-${i}`, pattern);
        }
        return child;
    });
}

function createMarkdownHighlightComponents(pattern: RegExp): Components {
    const hl = (children: React.ReactNode, prefix: string) => highlightChildren(children, prefix, pattern);
    return {
        p: ({ children, ...props }) => <p {...props}>{hl(children, 'md-p')}</p>,
        li: ({ children, ...props }) => <li {...props}>{hl(children, 'md-li')}</li>,
        strong: ({ children, ...props }) => <strong {...props}>{hl(children, 'md-strong')}</strong>,
        em: ({ children, ...props }) => <em {...props}>{hl(children, 'md-em')}</em>,
        td: ({ children, ...props }) => <td {...props}>{hl(children, 'md-td')}</td>,
        th: ({ children, ...props }) => <th {...props}>{hl(children, 'md-th')}</th>,
        h1: ({ children, ...props }) => <h1 {...props}>{hl(children, 'md-h1')}</h1>,
        h2: ({ children, ...props }) => <h2 {...props}>{hl(children, 'md-h2')}</h2>,
        h3: ({ children, ...props }) => <h3 {...props}>{hl(children, 'md-h3')}</h3>,
    };
}

function parseContentParts(content: string): ContentPart[] | null {
    if (!content) return null;

    const parts: ContentPart[] = [];
    let currentIndex = 0;
    let partIndex = 0;

    while (currentIndex < content.length) {
        const nextReference = findNextReference(content, currentIndex);
        if (!nextReference) {
            break;
        }

        if (nextReference.startIndex > currentIndex) {
            parts.push({
                type: 'text',
                content: content.slice(currentIndex, nextReference.startIndex),
                start: currentIndex,
                key: `text-${partIndex++}`
            });
        }

        parts.push({
            type: 'reference',
            date: nextReference.date,
            index: nextReference.index,
            ...(nextReference.author ? { author: nextReference.author } : {}),
            displayText: nextReference.matchText,
            key: `ref-${nextReference.date}-${nextReference.index}-${partIndex++}`
        });

        currentIndex = nextReference.endIndex;
    }

    if (currentIndex < content.length) {
        parts.push({
            type: 'text',
            content: content.slice(currentIndex),
            start: currentIndex,
            key: `text-${partIndex++}`
        });
    }

    return parts;
}

/**
 * Parses entry content for cross-reference patterns and renders them as clickable links.
 * Patterns supported:
 * - "[[yyyy-mm-dd]]" - Links to the first entry on that date
 * - "[[yyyy-mm-dd#X]]" - Links to entry #X on that date
 * - "[[yyyy-mm-dd#X@username]]" - Links to entry #X of that day by another member of a shared diary
 * - "entry (yyyy-mm-dd)" - Legacy compatibility for links created this week
 * - "entry (yyyy-mm-dd--X)" - Legacy compatibility for indexed links created this week
 */
function EntryContentRenderer({ 
    content, 
    format,
    onNavigateToEntry, 
    sourceEntry,
    maxLength,
    searchTerm,
    searchMatches,
    onToggleTask,
    t,
    attachments,
    attachmentUrl,
    eagerImages,
    theme,
}: Readonly<EntryContentRendererProps>) {
    const highlightPattern = useMemo(
        () => buildSearchHighlightPattern(searchTerm, searchMatches),
        [searchTerm, searchMatches]
    );
    const markdownComponents = useMemo(
        () => highlightPattern ? createMarkdownHighlightComponents(highlightPattern) : undefined,
        [highlightPattern]
    );

    const displayContent = useMemo(() => (
        maxLength && content && content.length > maxLength
            ? content.slice(0, maxLength) + '...'
            : content
    ), [content, maxLength]);

    const parts = useMemo(() => parseContentParts(displayContent), [displayContent]);
    const { byHandle: mentionPeople } = useMentionPeople();
    const mentionTitle = useMemo(
        () => (t ? (person: Person) => t('personMentionTitle', { name: person.name }) : undefined),
        [t]
    );
    const plainText = (text: string, key: string) => linkMentions(text, key, highlightPattern, mentionPeople, mentionTitle);
    const taskLines = useMemo(
        () => (format === 'markdown' && onToggleTask ? findTaskLines(content) : null),
        [content, format, onToggleTask]
    );
    const inlineImages = useMemo<InlineImageScope | null>(
        () => (attachments && t ? { attachments, theme, t, fileUrlOf: attachmentUrl, eager: eagerImages } : null),
        [attachments, attachmentUrl, eagerImages, theme, t]
    );
    // The renderer itself when its chunk is already there, so nothing shows as plain text first; chosen once,
    // as a change of component type would mount the entry's Markdown anew (and lose a ticked box's focus)
    const [MarkdownRenderer] = useState<ComponentType<ComponentProps<MarkdownRendererComponent>>>(() => loadedMarkdownRenderer ?? LazyMarkdownRenderer);
    const taskListFrom = (start: number): MarkdownTaskList | undefined => (taskLines && onToggleTask
        ? { lineOffset: countLinesBefore(displayContent, start), taskLines, onToggle: onToggleTask }
        : undefined);

    // Without a navigation handler (previews, the public feed) a reference is plain styled text,
    // so it never becomes a dead button or a button nested inside a clickable card.
    const renderReference = (part: ReferenceContentPart) => {
        if (!onNavigateToEntry) {
            return <span key={part.key} className="entry-reference-link">{part.displayText}</span>;
        }

        const indexSuffix = part.index > 1 ? ` (#${part.index})` : '';
        return (
            <button
                key={part.key}
                type="button"
                className="entry-reference-link"
                onClick={(e) => {
                    e.stopPropagation();
                    // A link naming no writer numbers the source entry's writer's entries
                    onNavigateToEntry(part.date, part.index, sourceEntry, part.author);
                }}
                title={t?.('navigateToEntryOn', { date: part.date, index: indexSuffix })}
            >
                {part.displayText}
            </button>
        );
    };

    // Markdown entries are rendered part by part between cross-references, which stay links
    const renderMarkdown = () => {
        if (!parts || parts.length === 0) {
            return (
                <Suspense fallback={<MarkdownFallback text={displayContent} />}>
                    <MarkdownRenderer content={displayContent} components={markdownComponents} taskList={taskListFrom(0)} mentionPeople={mentionPeople} mentionTitle={mentionTitle} />
                </Suspense>
            );
        }

        return (
            <>
                {parts.map((part) => {
                    if (part.type === 'text') {
                        return (
                            <Suspense key={part.key} fallback={<MarkdownFallback text={part.content || ''} />}>
                                <MarkdownRenderer content={part.content || ''} components={markdownComponents} taskList={taskListFrom(part.start)} mentionPeople={mentionPeople} mentionTitle={mentionTitle} />
                            </Suspense>
                        );
                    }

                    if (part.type === 'reference') {
                        return renderReference(part);
                    }

                    return null;
                })}
            </>
        );
    };

    if (format === 'markdown') {
        return (
            <InlineImageContext.Provider value={inlineImages}>
                {renderMarkdown()}
            </InlineImageContext.Provider>
        );
    }

    // Plain text rendering mode (original behavior)
    if (!parts || parts.length === 0) {
        return <>{plainText(displayContent, 'root')}</>;
    }

    return (
        <>
            {parts.map((part) => {
                if (part.type === 'text') {
                    return <span key={part.key}>{plainText(part.content || '', part.key)}</span>;
                }

                if (part.type === 'reference') {
                    return renderReference(part);
                }

                return null;
            })}
        </>
    );
}

export default EntryContentRenderer;
