import type { RefObject } from 'react';
import type { ImportExportSection, TranslationFunction } from '../../types';
import type { CloudProviderType } from '../../services/api/cloudSyncService';
import { longDaySpan } from '../../utils/calendarNames';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { CLOUD_PROVIDER_NAMES } from '../CloudProviderIcons';
import LocalDay from '../LocalDay/LocalDay';
import './ImportExportBookSection.css';
import {
    BOOK_CHAPTER_MODE_OPTIONS,
    BOOK_CHAPTER_ORDER_OPTIONS,
    BOOK_FORMAT_OPTIONS,
    BOOK_TAG_SCOPE_OPTIONS,
    BOOK_WEAVING_MODE_OPTIONS,
    type BookChapterMode,
    type BookChapterOrder,
    type BookFormat,
    type BookOptions,
    type BookPickedEntries,
    type BookPreviewData,
    type BookTagScope,
    type BookVersionData,
    type BookWeavingMode,
} from './ImportExport.types';
import { BookCoverControls } from './ImportExportBookCover';
import { BookInteriorControls } from './ImportExportBookInterior';
import { BookPagesControls } from './ImportExportBookPages';
import { BookSourceControls } from './ImportExportBookSource';
import { describeBookVersionChanges, describeBookVersionSource } from './bookSource';
import { bookUsesAi } from './bookFile';
import type { SavedSearch } from '../../services/api/savedSearchesService';
import type { BookSourceLoad } from './useBookSourceData';

const BOOK_CHECKBOXES: ReadonlyArray<{
    key: 'narrative' | 'chapterFraming' | 'embedImages' | 'includeUntagged' | 'includeDates' | 'includeLocation' | 'includeToc';
    labelKey: string;
}> = [
    { key: 'narrative', labelKey: 'bookNarrative' },
    { key: 'chapterFraming', labelKey: 'bookChapterFraming' },
    { key: 'embedImages', labelKey: 'bookEmbedImages' },
    { key: 'includeUntagged', labelKey: 'bookIncludeUntagged' },
    { key: 'includeDates', labelKey: 'bookIncludeDates' },
    { key: 'includeLocation', labelKey: 'bookIncludeLocation' },
    { key: 'includeToc', labelKey: 'bookIncludeToc' },
];

const BOOK_PROGRESS_STEPS = [35, 68, 92] as const;

const TITLE_PLACEHOLDER_KEYS: Record<BookOptions['source'], string> = {
    journal: 'bookTitlePlaceholder',
    savedSearch: 'bookTitlePlaceholderSavedSearch',
    entries: 'bookTitlePlaceholderEntries',
};

export function BookSection({
    activeSection,
    sectionRef,
    diaryName,
    options,
    aiOn,
    preview,
    sourceReady,
    sourceNote,
    savedSearches,
    pickedEntries,
    generating,
    uploading,
    savingVersion,
    versions,
    downloadingVersionId,
    connectedProviders,
    cloudProvider,
    onOptionChange,
    onCloudProviderChange,
    onPreview,
    onPagePreview,
    onDownload,
    onUpload,
    onCreateVersion,
    onVersionDownload,
    onUseVersionEntries,
    onVersionShare,
    language,
    t,
}: Readonly<{
    activeSection: ImportExportSection;
    sectionRef: RefObject<HTMLElement | null>;
    diaryName?: string;
    options: BookOptions;
    /** Whether the AI options are offered: AI is on, and the book is not of a diary with AI off. */
    aiOn: boolean;
    preview: BookPreviewData | null;
    /** Whether the source names its entries, so the book can be previewed and generated. */
    sourceReady: boolean;
    /** Says what the book is built from when a Make a book action chose it (a person's saved search). */
    sourceNote?: string;
    savedSearches: BookSourceLoad<SavedSearch[]>;
    pickedEntries: BookSourceLoad<BookPickedEntries>;
    generating: boolean;
    uploading: boolean;
    savingVersion: boolean;
    versions: BookVersionData[];
    downloadingVersionId: number | null;
    connectedProviders: CloudProviderType[];
    cloudProvider: CloudProviderType | '';
    onOptionChange: <K extends keyof BookOptions>(key: K, value: BookOptions[K]) => void;
    onCloudProviderChange: (provider: CloudProviderType | '') => void;
    onPreview: () => void;
    onPagePreview: () => void;
    onDownload: () => void;
    onUpload: () => void;
    onCreateVersion: () => void;
    onVersionDownload: (version: BookVersionData) => void;
    onUseVersionEntries: (version: BookVersionData) => void;
    /** Opens the private share links of a version. */
    onVersionShare: (version: BookVersionData) => void;
    language: Language;
    t: TranslationFunction;
}>) {
    const generatingLabel = t(uploading ? 'uploadingBook' : 'generatingBook');
    const progressLabel = savingVersion
        ? t('savingBookVersion')
        : generatingLabel;
    const usesAi = bookUsesAi(options);
    // The AI options are left out while AI is switched off, or the book is of a diary with AI off
    const checkboxes = aiOn ? BOOK_CHECKBOXES : BOOK_CHECKBOXES.filter(({ key }) => key !== 'narrative' && key !== 'chapterFraming');

    return (
        <section ref={sectionRef} className={`io-section ${activeSection === 'book' ? 'is-route-target' : ''}`} id="book-section">
            <h2>{t('book')}</h2>
            <p className="section-description">{t('bookDescription', { diaryName: diaryName || '' })}</p>

            <div className="export-controls book-controls">
                <BookSourceControls
                    options={options}
                    diaryName={diaryName}
                    note={sourceNote}
                    savedSearches={savedSearches}
                    pickedEntries={pickedEntries}
                    onOptionChange={onOptionChange}
                    language={language}
                    t={t}
                />

                <div className="book-options-grid book-options-grid--title">
                    <div className="export-option-group book-field">
                        <label htmlFor="book-title">{t('bookTitleLabel')}</label>
                        <input
                            id="book-title"
                            type="text"
                            value={options.title}
                            placeholder={t(TITLE_PLACEHOLDER_KEYS[options.source])}
                            maxLength={200}
                            onChange={(event) => onOptionChange('title', event.target.value)}
                        />
                    </div>
                    <div className="export-option-group book-field">
                        <label htmlFor="book-author">{t('bookAuthorLabel')}</label>
                        <input
                            id="book-author"
                            type="text"
                            value={options.author}
                            placeholder={t('bookAuthorPlaceholder')}
                            maxLength={200}
                            onChange={(event) => onOptionChange('author', event.target.value)}
                        />
                    </div>
                </div>

                <BookCoverControls options={options} onOptionChange={onOptionChange} t={t} />
                <BookInteriorControls options={options} onOptionChange={onOptionChange} t={t} />
                <BookPagesControls options={options} onOptionChange={onOptionChange} t={t} />

                <div className="book-options-grid book-options-grid--settings">
                    <div className="export-option-group export-option-group--format book-field">
                        <label htmlFor="book-format">{t('bookFormatLabel')}</label>
                        <select
                            id="book-format"
                            value={options.format}
                            onChange={(event) => onOptionChange('format', event.target.value as BookFormat)}
                            className="format-select"
                        >
                            {BOOK_FORMAT_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
                            ))}
                        </select>
                    </div>
                    <div className="export-option-group book-field">
                        <label htmlFor="book-chapter-mode">{t('bookChapterMode')}</label>
                        <select
                            id="book-chapter-mode"
                            value={options.chapterMode}
                            onChange={(event) => onOptionChange('chapterMode', event.target.value as BookChapterMode)}
                            className="format-select"
                            aria-describedby={options.chapterMode === 'eras' ? 'book-chapter-mode-eras' : undefined}
                        >
                            {BOOK_CHAPTER_MODE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
                            ))}
                        </select>
                    </div>
                    <div className="export-option-group book-field">
                        <label htmlFor="book-chapter-order">{t('bookChapterOrder')}</label>
                        <select
                            id="book-chapter-order"
                            value={options.chapterOrder}
                            onChange={(event) => onOptionChange('chapterOrder', event.target.value as BookChapterOrder)}
                            className="format-select"
                            disabled={options.chapterMode !== 'tags'}
                        >
                            {BOOK_CHAPTER_ORDER_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
                            ))}
                        </select>
                    </div>
                    <div className="export-option-group book-field">
                        <label htmlFor="book-tag-scope">{t('bookTagScope')}</label>
                        <select
                            id="book-tag-scope"
                            value={options.tagScope}
                            onChange={(event) => onOptionChange('tagScope', event.target.value as BookTagScope)}
                            className="format-select"
                            disabled={options.chapterMode !== 'tags'}
                        >
                            {BOOK_TAG_SCOPE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
                            ))}
                        </select>
                    </div>
                    {aiOn && <div className="export-option-group book-field">
                        <label htmlFor="book-weaving-mode">{t('bookWeavingMode')}</label>
                        <select
                            id="book-weaving-mode"
                            value={options.weavingMode}
                            onChange={(event) => onOptionChange('weavingMode', event.target.value as BookWeavingMode)}
                            className="format-select"
                            disabled={!options.narrative}
                        >
                            {BOOK_WEAVING_MODE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
                            ))}
                        </select>
                    </div>}
                </div>

                {options.chapterMode === 'eras' && (
                    <p id="book-chapter-mode-eras" className="book-field-hint">{t('bookErasHint')}</p>
                )}
                <div className="export-option-row book-checkbox-row">
                    {checkboxes.map((checkbox) => (
                        <label key={checkbox.key} className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={options[checkbox.key]}
                                onChange={(event) => onOptionChange(checkbox.key, event.target.checked)}
                            />
                            {t(checkbox.key === 'includeUntagged' && options.chapterMode === 'eras' ? 'bookIncludeOutsideEras' : checkbox.labelKey)}
                        </label>
                    ))}
                </div>

                {generating && (
                    <div className="book-progress">
                        <progress className="sr-only" aria-label={progressLabel} aria-valuetext={progressLabel} />
                        <div className="book-progress__track" aria-hidden="true">
                            {BOOK_PROGRESS_STEPS.map((step) => (
                                <span key={step} className="book-progress__marker" style={{ left: `${step}%` }} />
                            ))}
                            <span className="book-progress__bar motion-loader" />
                        </div>
                        <span className="book-progress__label">{progressLabel}</span>
                    </div>
                )}

                <div className="export-option-row book-action-row">
                    <button type="button" className="io-btn secondary" onClick={onPreview} disabled={generating || !sourceReady}>
                        {t('previewBook')}
                    </button>
                    <button
                        type="button"
                        className="io-btn secondary"
                        onClick={onPagePreview}
                        disabled={generating || !sourceReady}
                        aria-describedby={usesAi ? 'book-page-preview-ai' : undefined}
                    >
                        <span className="codicon codicon-book" aria-hidden="true" />
                        {t('bookPagePreview')}
                    </button>
                    <button type="button" className="io-btn primary" onClick={onDownload} disabled={generating || !sourceReady}>
                        <span className="codicon codicon-cloud-download" aria-hidden="true" />
                        {generating && !uploading && !savingVersion ? t('generatingBook') : t('downloadBook')}
                    </button>
                    <button type="button" className="io-btn secondary" onClick={onCreateVersion} disabled={generating || !sourceReady}>
                        <span className="codicon codicon-history" aria-hidden="true" />
                        {versions.length > 0 ? t('updateBookVersion') : t('createBookVersion')}
                    </button>
                </div>

                {usesAi && (
                    <p id="book-page-preview-ai" className="book-field-hint book-ai-notice">{t('bookPagePreviewAiNotice')}</p>
                )}

                <div className="book-cloud-row">
                    <div className="export-option-group book-field book-cloud-provider">
                        <label htmlFor="book-cloud-provider">{t('bookCloudProvider')}</label>
                        <select
                            id="book-cloud-provider"
                            className="format-select"
                            value={cloudProvider}
                            disabled={connectedProviders.length === 0 || generating}
                            onChange={(event) => onCloudProviderChange(event.target.value as CloudProviderType)}
                        >
                            {connectedProviders.length === 0 && (
                                <option value="">{t('bookCloudProviderPlaceholder')}</option>
                            )}
                            {connectedProviders.map((provider) => (
                                <option key={provider} value={provider}>{CLOUD_PROVIDER_NAMES[provider]}</option>
                            ))}
                        </select>
                    </div>
                    <button type="button"
                        className="io-btn secondary book-cloud-upload"
                        onClick={onUpload}
                        disabled={!cloudProvider || generating || !sourceReady}
                    >
                        <span className="codicon codicon-cloud-upload" aria-hidden="true" />
                        {uploading ? t('uploadingBook') : t('uploadBook')}
                    </button>
                    {connectedProviders.length === 0 && (
                        <span className="book-cloud-hint">{t('bookCloudConnectHint')}</span>
                    )}
                </div>
            </div>

            <div className="book-version-history">
                <h3>{t('bookVersionHistory')}</h3>
                {versions.length === 0 ? (
                    <p className="section-description">{t('bookVersionEmpty')}</p>
                ) : (
                    <ol className="book-version-list">
                        {versions.map((version) => (
                            <li key={version.id} className="book-version-item">
                                <div className="book-version-item__main">
                                    <strong>{t('bookVersionNumber', { version: version.versionNumber })}</strong>
                                    <span>{version.title}</span>
                                    <span className="book-version-item__meta">
                                        {version.format.toUpperCase()} · <LocalDay instant={version.createdAt} language={language} /> · {' '}
                                        {t('bookVersionCounts', {
                                            chapters: pluralPhrase(t, 'bookVersionChapters', version.chapterCount, language),
                                            entries: pluralPhrase(t, 'bookVersionEntries', version.entryCount, language),
                                        })}
                                    </span>
                                    <span className="book-version-item__changes">{describeBookVersionChanges(version, t, language)}</span>
                                    <span className="book-version-item__meta">{describeBookVersionSource(version.source, t, language)}</span>
                                </div>
                                {/* Together at the row's end, so the buttons line up from one version to the next */}
                                <div className="book-version-item__actions">
                                    {version.source.kind === 'entries' && (
                                        <button
                                            type="button"
                                            className="io-btn secondary book-version-item__use"
                                            aria-label={t('bookVersionUseEntriesLabel', { version: version.versionNumber })}
                                            disabled={generating}
                                            onClick={() => onUseVersionEntries(version)}
                                        >
                                            {t('bookVersionUseEntries')}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="io-icon-btn"
                                        aria-label={t('shareBookVersionPrivately', { version: version.versionNumber })}
                                        title={t('shareBookVersionPrivately', { version: version.versionNumber })}
                                        aria-haspopup="dialog"
                                        onClick={() => onVersionShare(version)}
                                    >
                                        <span className="codicon codicon-lock" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        className="io-icon-btn"
                                        aria-label={t('downloadBookVersion', { version: version.versionNumber })}
                                        title={t('downloadBookVersion', { version: version.versionNumber })}
                                        disabled={downloadingVersionId !== null}
                                        onClick={() => onVersionDownload(version)}
                                    >
                                        <span className={`codicon codicon-${downloadingVersionId === version.id ? 'loading codicon-modifier-spin' : 'cloud-download'}`} aria-hidden="true" />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ol>
                )}
            </div>

            {preview && (
                <div className="preview-box">
                    <h3>{t('bookOutline')}</h3>
                    <div className="preview-stats">
                        <div className="stat">
                            <span className="stat-value">{preview.chapterCount}</span>
                            <span className="stat-label">{t('bookChaptersCount')}</span>
                        </div>
                        <div className="stat">
                            <span className="stat-value">{preview.entryCount}</span>
                            <span className="stat-label">{t('bookEntriesCount')}</span>
                        </div>
                    </div>
                    {preview.chapters.length === 0 ? (
                        <p className="section-description">{t('bookNoChapters')}</p>
                    ) : (
                        <ol className="book-chapter-list">
                            {preview.chapters.map((chapter) => (
                                <li key={chapter.title}>
                                    {chapter.title}
                                    {' '}
                                    <span className="book-chapter-meta">
                                        ({chapter.entryCount} · {longDaySpan(chapter.firstDate, chapter.lastDate, language)})
                                    </span>
                                </li>
                            ))}
                        </ol>
                    )}
                </div>
            )}
        </section>
    );
}
