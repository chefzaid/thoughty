import type { ChangeEvent, ReactNode, RefObject } from 'react';
import type { ImportExportFormat, ImportExportSection, TranslationFunction } from '../../types';
import { EXPORT_FORMAT_OPTIONS, type FormatConfig, type PreviewData } from './ImportExport.types';
import { useAppLimits } from '../../utils/appLimits';
import HelpArticleLink from '../HelpCentre/HelpArticleLink';
import './ImportExportPanels.css';

const DATE_FORMAT_OPTIONS = ['YYYY-MM-DD', 'DD-MM-YYYY', 'MM-DD-YYYY', 'YYYY/MM/DD', 'DD/MM/YYYY'] as const;
const COUNTED_FIELDS: ReadonlyArray<{ key: 'entrySeparator' | 'sameDaySeparator'; labelKey: string }> = [
    { key: 'entrySeparator', labelKey: 'entrySeparator' },
    { key: 'sameDaySeparator', labelKey: 'sameDaySeparator' },
];
const COMPACT_FIELDS: ReadonlyArray<{ key: 'datePrefix' | 'dateSuffix' | 'tagOpenBracket' | 'tagCloseBracket' | 'tagSeparator'; labelKey: string; maxLength?: number }> = [
    { key: 'datePrefix', labelKey: 'datePrefix' },
    { key: 'dateSuffix', labelKey: 'dateSuffix' },
    { key: 'tagOpenBracket', labelKey: 'tagOpenBracket', maxLength: 2 },
    { key: 'tagCloseBracket', labelKey: 'tagCloseBracket', maxLength: 2 },
    { key: 'tagSeparator', labelKey: 'tagSeparator', maxLength: 2 },
];

export function RouteActions({
    activeSection,
    onSelectSection,
    showBook = true,
    t,
}: Readonly<{
    activeSection: ImportExportSection;
    onSelectSection: (section: ImportExportSection) => void;
    /** False while the book converter is switched off. */
    showBook?: boolean;
    t: TranslationFunction;
}>) {
    const sections: readonly ImportExportSection[] = showBook ? ['export', 'import', 'book'] : ['export', 'import'];
    return (
        <nav className="io-route-actions" aria-label={t('importExport')}>
            {sections.map((section) => (
                <button
                    key={section}
                    type="button"
                    className={`io-btn ${activeSection === section ? 'primary' : 'secondary'}`}
                    onClick={() => onSelectSection(section)}
                >
                    {t(section)}
                </button>
            ))}
        </nav>
    );
}

export function ExportSection({
    activeSection,
    sectionRef,
    diaryName,
    exportFormat,
    includeVisibility,
    includeLocation,
    onChangeExportFormat,
    onToggleIncludeVisibility,
    onToggleIncludeLocation,
    onExport,
    t,
}: Readonly<{
    activeSection: ImportExportSection;
    sectionRef: RefObject<HTMLElement | null>;
    diaryName?: string;
    exportFormat: ImportExportFormat;
    includeVisibility: boolean;
    /** Places go only into a JSON file, so the option shows for that format. */
    includeLocation: boolean;
    onChangeExportFormat: (format: ImportExportFormat) => void;
    onToggleIncludeVisibility: () => void;
    onToggleIncludeLocation: () => void;
    onExport: () => void;
    t: TranslationFunction;
}>) {
    return (
        <section ref={sectionRef} className={`io-section ${activeSection === 'export' ? 'is-route-target' : ''}`} id="export-section">
            <h2>{t('export')}</h2>
            <p className="section-description">{t('exportDescription', { diaryName: diaryName || '' })}</p>
            <div className="export-controls">
                <div className="export-option-row export-option-row--split">
                    <div className="export-option-group export-option-group--format">
                        <label htmlFor="export-format">{t('exportFormat')}</label>
                        <select
                            id="export-format"
                            value={exportFormat}
                            onChange={(event) => onChangeExportFormat(event.target.value as ImportExportFormat)}
                            className="format-select"
                        >
                            {EXPORT_FORMAT_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
                            ))}
                        </select>
                    </div>
                    <div className="export-option-group export-option-group--visibility">
                        <label className="checkbox-label">
                            <input type="checkbox" checked={includeVisibility} onChange={onToggleIncludeVisibility} />
                            {t('includeVisibilityShort')}
                        </label>
                        {exportFormat === 'json' && (
                            <label className="checkbox-label" title={t('includeLocationHint')}>
                                <input type="checkbox" checked={includeLocation} onChange={onToggleIncludeLocation} />
                                {t('includeLocationShort')}
                            </label>
                        )}
                    </div>
                    <button type="button" className="io-btn primary" onClick={onExport}>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        {t('downloadExport')}
                    </button>
                </div>
            </div>
        </section>
    );
}

export function ImportSection({
    activeSection,
    sectionRef,
    diaryName,
    preview,
    skipDuplicates,
    importing,
    onFileSelect,
    onSetSkipDuplicates,
    onImport,
    appImportContent,
    readingNotesContent,
    calendarImportContent,
    cloudImportContent,
    t,
}: Readonly<{
    activeSection: ImportExportSection;
    sectionRef: RefObject<HTMLElement | null>;
    diaryName?: string;
    preview: PreviewData | null;
    skipDuplicates: boolean;
    importing: boolean;
    onFileSelect: (event: ChangeEvent<HTMLInputElement>) => void | Promise<void>;
    onSetSkipDuplicates: (value: boolean) => void;
    onImport: () => void;
    appImportContent?: ReactNode;
    readingNotesContent?: ReactNode;
    calendarImportContent?: ReactNode;
    cloudImportContent?: ReactNode;
    t: TranslationFunction;
}>) {
    const { importArchiveMb } = useAppLimits();
    return (
        <section ref={sectionRef} className={`io-section ${activeSection === 'import' ? 'is-route-target' : ''}`} id="import-section">
            <h2>{t('import')}</h2>
            <p className="section-description">
                {t('importDescription', { diaryName: diaryName || '' })} <span id="file-input-types">{t('importFileTypes', { importArchiveMb })}</span>
            </p>
            <p className="section-description">
                <HelpArticleLink category="import-and-export" article="import-files">{t('helpLinkImport')}</HelpArticleLink>
            </p>

            <div className="file-upload">
                <input
                    type="file"
                    id="file-input"
                    accept=".txt,.json,.md,.csv,.zip"
                    aria-describedby="file-input-types"
                    onChange={onFileSelect}
                />
                <label htmlFor="file-input" className="file-label">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    {t('chooseFile')}
                </label>
            </div>

            {preview && (
                <div className="preview-box">
                    <h3>{t('previewSummary')}</h3>
                    <div className="preview-stats">
                        <div className="stat">
                            <span className="stat-value">{preview.totalCount}</span>
                            <span className="stat-label">{t('entriesFound')}</span>
                        </div>
                        <div className={`stat ${preview.duplicateCount > 0 ? 'warning' : ''}`}>
                            <span className="stat-value">{preview.duplicateCount}</span>
                            <span className="stat-label">{t('duplicatesFound')}</span>
                        </div>
                        {preview.fileCount !== undefined && (
                            <div className="stat">
                                <span className="stat-value">{preview.fileCount}</span>
                                <span className="stat-label">{t('filesFound')}</span>
                            </div>
                        )}
                    </div>

                    {preview.duplicateCount > 0 && (
                        <div className="duplicate-option">
                            <label className="checkbox-label">
                                <input type="checkbox" checked={skipDuplicates} onChange={(event) => onSetSkipDuplicates(event.target.checked)} />
                                {t('skipDuplicates')}
                            </label>
                        </div>
                    )}

                    <button type="button" className="io-btn primary" onClick={onImport} disabled={importing}>
                        {importing ? t('importing') : t('confirmImport')}
                    </button>
                </div>
            )}

            {appImportContent}
            {readingNotesContent}
            {calendarImportContent}
            {cloudImportContent}
        </section>
    );
}

export function FormatSection({
    formatConfig,
    onInputChange,
    onSave,
    t,
}: Readonly<{
    formatConfig: FormatConfig;
    onInputChange: (key: keyof FormatConfig, value: string) => void;
    onSave: () => void;
    t: TranslationFunction;
}>) {
    return (
        <section className="io-section format-section">
            <h2>{t('formatSettings')}</h2>
            <p className="section-description">{t('formatDescription')}</p>
            <div className="format-grid">
                <div className="format-row format-row--separators">
                    {COUNTED_FIELDS.map((field) => (
                        <div key={field.key} className="format-field">
                            <label htmlFor={`format-${field.key}`}>{t(field.labelKey)}</label>
                            <div className="input-with-count">
                                <input id={`format-${field.key}`} type="text" value={formatConfig[field.key]} onChange={(event) => onInputChange(field.key, event.target.value)} />
                                <span className="char-count">{formatConfig[field.key].length}</span>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="format-row format-row--compact">
                    {COMPACT_FIELDS.map((field) => (
                        <div key={field.key} className="format-field format-field--compact">
                            <label htmlFor={`format-${field.key}`}>{t(field.labelKey)}</label>
                            <input
                                id={`format-${field.key}`}
                                type="text"
                                value={formatConfig[field.key]}
                                onChange={(event) => onInputChange(field.key, event.target.value)}
                                maxLength={field.maxLength}
                            />
                        </div>
                    ))}
                    <div className="format-field format-field--compact">
                        <label htmlFor="format-titlePlacement">{t('titlePlacement')}</label>
                        <select id="format-titlePlacement" value={formatConfig.titlePlacement ?? 'header'} onChange={(event) => onInputChange('titlePlacement', event.target.value)}>
                            <option value="header">{t('titlePlacementHeader')}</option>
                            <option value="firstLine">{t('titlePlacementFirstLine')}</option>
                        </select>
                    </div>
                    <div className="format-field format-field--compact">
                        <label htmlFor="format-dateFormat">{t('dateFormat')}</label>
                        <select id="format-dateFormat" value={formatConfig.dateFormat} onChange={(event) => onInputChange('dateFormat', event.target.value)}>
                            {DATE_FORMAT_OPTIONS.map((option) => (
                                <option key={option} value={option}>{option}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
            <button type="button" className="io-btn secondary" onClick={onSave}>{t('saveFormat')}</button>
        </section>
    );
}

export function DangerZoneSection({
    confirmDeleteAll,
    deleting,
    deleteAllLabel,
    diaryName,
    onCancelDelete,
    onDeleteAll,
    t,
}: Readonly<{
    confirmDeleteAll: boolean;
    deleting: boolean;
    deleteAllLabel: string;
    diaryName?: string;
    onCancelDelete: () => void;
    onDeleteAll: () => void;
    t: TranslationFunction;
}>) {
    return (
        <section className="io-section danger-zone">
            <h2>{t('dangerZone')}</h2>
            <p className="section-description">{t('deleteAllDescription', { diaryName: diaryName || '' })}</p>
            <div className="danger-actions">
                {confirmDeleteAll && (
                    <button type="button" className="io-btn secondary" onClick={onCancelDelete}>{t('cancel')}</button>
                )}
                <button type="button" className="io-btn danger" onClick={onDeleteAll} disabled={deleting}>{deleteAllLabel}</button>
            </div>
        </section>
    );
}