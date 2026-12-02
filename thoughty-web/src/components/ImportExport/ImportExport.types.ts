import type { ReactNode } from 'react';
import type { components, paths } from '../../generated/openapi';
import type { CloudExportFormat, ImportExportFormat, ImportExportSection, TranslationFunction } from '../../types';
import type { CloudProviderType } from '../../services/api/cloudSyncService';
import type { Language } from '../../utils/translations';
import type { BookStart } from '../../utils/appRouting';

export const CLOUD_PROVIDERS = ['google_drive', 'onedrive', 'dropbox'] as const satisfies readonly CloudProviderType[];
export const EXPORT_FORMAT_OPTIONS: ReadonlyArray<{ value: ImportExportFormat; labelKey: string }> = [
    { value: 'txt', labelKey: 'formatTxt' },
    { value: 'json', labelKey: 'formatJson' },
    { value: 'md', labelKey: 'formatMd' },
    { value: 'csv', labelKey: 'formatCsv' },
    { value: 'pdf', labelKey: 'bookFormatPdf' },
    { value: 'epub', labelKey: 'bookFormatEpub' },
    { value: 'html', labelKey: 'bookFormatHtml' },
    { value: 'zip', labelKey: 'formatMarkdownFolder' },
];

// Cloud sync uploads support the text-based formats only
export const CLOUD_FORMAT_OPTIONS: ReadonlyArray<{ value: CloudExportFormat; labelKey: string }> = [
    { value: 'txt', labelKey: 'formatTxt' },
    { value: 'json', labelKey: 'formatJson' },
    { value: 'md', labelKey: 'formatMd' },
];

export type BookFormat = 'pdf' | 'epub' | 'html' | 'md';
export type BookChapterMode = 'tags' | 'year' | 'month' | 'single' | 'eras';
/** Where the book's entries come from: the journal, a saved search, or entries picked in the journal. */
export type BookSource = 'journal' | 'savedSearch' | 'entries';
export type BookChapterOrder = 'alpha' | 'entries' | 'chrono';
export type BookTagScope = 'all' | 'first';
export type BookWeavingMode = 'strict' | 'creative';
export type BookCoverTheme = 'classic' | 'ocean' | 'forest' | 'rose';
/** The type, margins, chapter openings and photos of the book's pages, as the API takes them. */
export type BookInteriorTheme = NonNullable<NonNullable<paths['/api/books/export']['get']['parameters']['query']>['interiorTheme']>;

export const BOOK_FORMAT_OPTIONS: ReadonlyArray<{ value: BookFormat; labelKey: string }> = [
    { value: 'pdf', labelKey: 'bookFormatPdf' },
    { value: 'epub', labelKey: 'bookFormatEpub' },
    { value: 'html', labelKey: 'bookFormatHtml' },
    { value: 'md', labelKey: 'formatMd' },
];

export const BOOK_CHAPTER_MODE_OPTIONS: ReadonlyArray<{ value: BookChapterMode; labelKey: string }> = [
    { value: 'tags', labelKey: 'bookChapterModeTags' },
    { value: 'year', labelKey: 'bookChapterModeYear' },
    { value: 'month', labelKey: 'bookChapterModeMonth' },
    { value: 'single', labelKey: 'bookChapterModeSingle' },
    { value: 'eras', labelKey: 'bookChapterModeEras' },
];

export const BOOK_CHAPTER_ORDER_OPTIONS: ReadonlyArray<{ value: BookChapterOrder; labelKey: string }> = [
    { value: 'alpha', labelKey: 'chapterOrderAlpha' },
    { value: 'entries', labelKey: 'chapterOrderEntries' },
    { value: 'chrono', labelKey: 'chapterOrderChrono' },
];

export const BOOK_TAG_SCOPE_OPTIONS: ReadonlyArray<{ value: BookTagScope; labelKey: string }> = [
    { value: 'all', labelKey: 'tagScopeAll' },
    { value: 'first', labelKey: 'tagScopeFirst' },
];

export const BOOK_WEAVING_MODE_OPTIONS: ReadonlyArray<{ value: BookWeavingMode; labelKey: string }> = [
    { value: 'strict', labelKey: 'bookWeavingStrict' },
    { value: 'creative', labelKey: 'bookWeavingCreative' },
];

export const BOOK_SOURCE_OPTIONS: ReadonlyArray<{ value: BookSource; labelKey: string }> = [
    { value: 'journal', labelKey: 'bookSourceJournal' },
    { value: 'savedSearch', labelKey: 'bookSourceSavedSearch' },
    { value: 'entries', labelKey: 'bookSourceEntries' },
];

/** The longest dedication and epigraph the API takes (`BOOK_DEDICATION_TOO_LONG`, `BOOK_EPIGRAPH_TOO_LONG`). */
export const BOOK_DEDICATION_MAX_LENGTH = 300;
export const BOOK_EPIGRAPH_MAX_LENGTH = 500;

export interface BookOptions {
    source: BookSource;
    /** The saved search a saved-search book is built from. */
    savedSearchId: number | null;
    /** The entries of a hand-picked book, in the order they were picked. */
    entryIds: number[];
    title: string;
    author: string;
    /** A short dedication on its own page after the title page; empty for none. */
    dedication: string;
    /** A short epigraph on its own page after the dedication; empty for none. */
    epigraph: string;
    /** Ends the book with an "About this book" page: its dates, entry count and the day it was made. */
    closingPage: boolean;
    format: BookFormat;
    chapterMode: BookChapterMode;
    chapterOrder: BookChapterOrder;
    tagScope: BookTagScope;
    weavingMode: BookWeavingMode;
    includeUntagged: boolean;
    includeDates: boolean;
    /** Prints each entry's place under its date; places are private, so it is off until the writer ticks it. */
    includeLocation: boolean;
    includeToc: boolean;
    narrative: boolean;
    chapterFraming: boolean;
    embedImages: boolean;
    coverTheme: BookCoverTheme;
    coverImage: File | null;
    interiorTheme: BookInteriorTheme;
}

export const DEFAULT_BOOK_OPTIONS: BookOptions = {
    source: 'journal',
    savedSearchId: null,
    entryIds: [],
    title: '',
    author: '',
    dedication: '',
    epigraph: '',
    closingPage: false,
    format: 'pdf',
    chapterMode: 'tags',
    chapterOrder: 'alpha',
    tagScope: 'all',
    weavingMode: 'strict',
    includeUntagged: true,
    includeDates: true,
    includeLocation: false,
    includeToc: true,
    narrative: true,
    chapterFraming: false,
    embedImages: false,
    coverTheme: 'classic',
    coverImage: null,
    interiorTheme: 'standard',
};

// Book responses, derived from the API contract so a renamed field fails the type check
export type BookChapterPreview = components['schemas']['BookChapterPreviewDto'];
export type BookPreviewData = components['schemas']['BookPreviewResponseDto'];
export type BookVersionData = components['schemas']['BookVersionResponseDto'];
export type BookPickedEntries = components['schemas']['BookPickedEntriesResponseDto'];
export type BookPickedEntry = components['schemas']['BookPickedEntryDto'];

export function createProviderRecord<T>(value: T): Record<CloudProviderType, T> {
    return Object.fromEntries(CLOUD_PROVIDERS.map((provider) => [provider, value])) as Record<CloudProviderType, T>;
}

/** The TXT layout, as `GET /api/io/format` answers it; `titlePlacement` says where entry titles go. */
export type FormatConfig = components['schemas']['FormatConfigResponseDto'];

export type TitlePlacement = FormatConfig['titlePlacement'];

export interface PreviewData {
    totalCount: number;
    duplicateCount: number;
    /** A Markdown archive's files its entries name, which the import attaches again. */
    fileCount?: number;
}

export interface MessageState {
    type: 'success' | 'error';
    text: string;
    /** How long the message stays on screen before `AutoDismiss` hides it; without one it stays. */
    durationMs?: number;
}

export interface ImportExportRouteState {
    section: ImportExportSection;
    exportFormat: ImportExportFormat;
    includeVisibility: boolean;
}

export interface ImportExportProps {
    readonly theme?: 'light' | 'dark';
    readonly t: TranslationFunction;
    readonly language?: Language;
    readonly diaryId?: number | null;
    readonly diaryName?: string;
    /**
     * The writer's part in the shared diary picked (ADR 0026): its owner exports it and makes its book whole, a co-writer
     * their own entries of it. None for a diary that is not shared.
     */
    readonly sharedDiaryRole?: 'owner' | 'coWriter';
    /** Called after an app import created diaries, so the diary list can be refreshed. */
    readonly onDiariesChanged?: () => void;
    readonly initialSection?: ImportExportSection;
    readonly initialExportFormat?: ImportExportFormat;
    readonly initialIncludeVisibility?: boolean;
    /** What a Make a book action opens the book converter on: entries picked in the journal, or a person's saved search. */
    readonly initialBookStart?: BookStart | null;
    readonly onRouteStateChange?: (state: ImportExportRouteState) => void;
    /** The calendar import, shown in the Import section. */
    readonly calendarImport?: ReactNode;
}

export const DEFAULT_FORMAT_CONFIG: FormatConfig = {
    entrySeparator: '--------------------------------------------------------------------------------',
    sameDaySeparator: '********************************************************************************',
    datePrefix: '---',
    dateSuffix: '--',
    dateFormat: 'YYYY-MM-DD',
    tagOpenBracket: '[',
    tagCloseBracket: ']',
    tagSeparator: ',',
    titlePlacement: 'header',
};
