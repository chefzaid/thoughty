import { useEffect, useMemo, useRef, useState } from 'react';
import type { TranslationFunction } from '../../types';
import type { CloudFileInfo, CloudProviderType } from '../../services/api/cloudSyncService';
import { downloadBlob } from '../../utils/downloadFile';
import { writersToday } from '../../utils/entryDate';
import { readApiErrorMessage } from '../../services/api/base';
import type { BookStart } from '../../utils/appRouting';
import { appendBookSourceParams, bookVersionsQuery, describeBookStart, initialBookOptions, isBookSourceReady } from './bookSource';
import { useBookSourceData } from './useBookSourceData';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { useDiaryAiScope } from '../DiaryAi/diaryAiScope';
import { isCachedPdfFor, pdfSettings, readBookFile, type CachedBookPdf, type GeneratedBookFile } from './bookFile';
import {
    type BookOptions,
    type BookPreviewData,
    type BookVersionData,
    type MessageState,
} from './ImportExport.types';

const SOURCE_OPTION_KEYS: ReadonlySet<keyof BookOptions> = new Set(['source', 'savedSearchId', 'entryIds']);

/** The page-by-page preview: open, with the generated PDF once it is ready. */
export interface BookPagePreviewState {
    readonly file: GeneratedBookFile | null;
}

interface UseImportExportBookProps {
    authFetch: (url: string, options?: RequestInit) => Promise<Response>;
    connectedProviders: CloudProviderType[];
    diaryId?: number | null;
    /**
     * The book is of a shared diary the writer owns: its journal holds other members' entries, which no AI of the
     * writer's reads (ADR 0026), so it is plain (picked entries of theirs are refused by the server).
     */
    wholeSharedDiary?: boolean;
    /** What a Make a book action opens the converter on: entries picked in the journal, or a person's saved search. */
    initialStart?: BookStart | null;
    showMessage: (type: MessageState['type'], text: string, duration?: number) => void;
    t: TranslationFunction;
}

export function useImportExportBook({
    authFetch,
    connectedProviders,
    diaryId,
    wholeSharedDiary = false,
    initialStart,
    showMessage,
    t,
}: UseImportExportBookProps) {
    const [chosenOptions, setOptions] = useState<BookOptions>(() => initialBookOptions(initialStart, t));
    // Whether the writer chose the AI prose or chapter introductions themselves
    const [aiOptionsChosen, setAiOptionsChosen] = useState(false);
    // While AI is switched off, or the book is of a diary with AI off or set to ask, it is plain: no AI narrative
    // and no AI chapter framing (a saved search or picked entries from such a diary are refused by the server)
    const diaryAi = useDiaryAiScope(diaryId);
    const journalBook = chosenOptions.source === 'journal';
    const aiOn = useFeatureFlag('ai') && !((diaryAi.aiOff || wholeSharedDiary) && journalBook);
    // A book of all diaries while some leave AI out starts plain too, since the server refuses AI weaving of their
    // entries; the writer may still turn the AI options on, for a book that holds none of them
    const plainByDefault = diaryAi.aiOffLeftOut && journalBook && !aiOptionsChosen;
    const options = useMemo(
        () => (aiOn && !plainByDefault ? chosenOptions : { ...chosenOptions, narrative: false, chapterFraming: false }),
        [aiOn, chosenOptions, plainByDefault],
    );
    const sourceData = useBookSourceData({ authFetch, options });
    const sourceReady = isBookSourceReady(options);
    const versionsQuery = bookVersionsQuery(options, diaryId);
    const [preview, setPreview] = useState<BookPreviewData | null>(null);
    const [action, setAction] = useState<'download' | 'upload' | 'version' | null>(null);
    const [versions, setVersions] = useState<BookVersionData[]>([]);
    const [downloadingVersionId, setDownloadingVersionId] = useState<number | null>(null);
    const versionRequestRef = useRef(0);
    const [pagePreview, setPagePreview] = useState<BookPagePreviewState | null>(null);
    /** The last PDF generated, so previewing then downloading with the same settings generates it once. */
    const lastPdfRef = useRef<CachedBookPdf | null>(null);
    const pagePreviewAbortRef = useRef<AbortController | null>(null);
    const [cloudProvider, setCloudProvider] = useState<CloudProviderType | ''>('');
    const selectedCloudProvider: CloudProviderType | '' = cloudProvider && connectedProviders.includes(cloudProvider)
        ? cloudProvider
        : connectedProviders[0] ?? '';

    useEffect(() => {
        let active = true;
        const requestId = ++versionRequestRef.current;
        setVersions([]);
        if (versionsQuery === null) {
            return undefined;
        }

        authFetch(`/api/books/versions?${versionsQuery}`)
            .then(async (response) => {
                if (!response.ok) {
                    return;
                }
                const loadedVersions = await response.json() as BookVersionData[];
                if (active && requestId === versionRequestRef.current) {
                    setVersions(loadedVersions);
                }
            })
            .catch((error: unknown) => console.error('Book version history failed:', error));

        return () => {
            active = false;
        };
    }, [authFetch, versionsQuery]);

    useEffect(() => () => pagePreviewAbortRef.current?.abort(), []);

    function buildParams(): URLSearchParams {
        const params = new URLSearchParams();
        appendBookSourceParams(params, options, diaryId);
        if (options.title.trim()) params.append('title', options.title.trim());
        if (options.author.trim()) params.append('author', options.author.trim());
        if (options.dedication.trim()) params.append('dedication', options.dedication.trim());
        if (options.epigraph.trim()) params.append('epigraph', options.epigraph.trim());
        if (options.format !== 'pdf') params.append('format', options.format);
        if (options.chapterMode !== 'tags') params.append('chapterMode', options.chapterMode);
        if (options.chapterOrder !== 'alpha') params.append('chapterOrder', options.chapterOrder);
        if (options.tagScope !== 'all') params.append('tagScope', options.tagScope);
        if (options.weavingMode !== 'strict') params.append('weavingMode', options.weavingMode);
        if (!options.includeUntagged) params.append('includeUntagged', 'false');
        if (!options.includeDates) params.append('includeDates', 'false');
        if (options.includeLocation) params.append('includeLocation', 'true');
        if (!options.includeToc) params.append('includeToc', 'false');
        if (!options.narrative) params.append('narrative', 'false');
        if (options.chapterFraming) params.append('chapterFraming', 'true');
        if (options.embedImages) params.append('embedImages', 'true');
        if (options.closingPage) params.append('closingPage', 'true');
        if (options.coverTheme !== 'classic') params.append('coverTheme', options.coverTheme);
        if (options.interiorTheme !== 'standard') params.append('interiorTheme', options.interiorTheme);
        // The book's date and file name, and the end of an ongoing life era, are the writer's own day
        params.append('today', writersToday());
        return params;
    }

    function buildCoverBody(): FormData | undefined {
        if (!options.coverImage) {
            return undefined;
        }
        const body = new FormData();
        body.append('coverImage', options.coverImage);
        return body;
    }

    function changeOption<K extends keyof BookOptions>(key: K, value: BookOptions[K]): void {
        if (key === 'narrative' || key === 'chapterFraming') {
            // The option not touched keeps what the writer sees, plain or not
            setAiOptionsChosen(true);
            setOptions((current) => ({ ...current, narrative: options.narrative, chapterFraming: options.chapterFraming, [key]: value }));
        } else {
            setOptions((current) => ({ ...current, [key]: value }));
        }
        // An outline of other entries would mislead
        if (SOURCE_OPTION_KEYS.has(key)) setPreview(null);
    }

    /** Builds the next version of a hand-picked book from the entries a saved version holds. */
    function pickVersionEntries(version: BookVersionData): void {
        setOptions((current) => ({ ...current, source: 'entries', entryIds: [...(version.source.entryIds ?? [])] }));
        setPreview(null);
    }

    async function failureMessage(response: Response, fallback: string): Promise<string> {
        return t(await readApiErrorMessage(response, fallback));
    }

    /** Generates the book; a refusal is shown and answers null. */
    async function requestBookFile(params: URLSearchParams, extension: string, signal?: AbortSignal): Promise<GeneratedBookFile | null> {
        const coverBody = buildCoverBody();
        const response = await authFetch(`/api/books/export?${params}`, coverBody
            ? { method: 'POST', body: coverBody, signal }
            : { method: 'GET', signal });
        if (!response.ok) {
            showMessage('error', await failureMessage(response, 'bookExportError'));
            return null;
        }
        return readBookFile(response, extension);
    }

    function saveBookFile(file: GeneratedBookFile): void {
        downloadBlob(file.blob, file.filename);
        showMessage('success', t('bookExportSuccess'), 3000);
    }

    /** Opens the page-by-page preview of the PDF these settings generate, reusing the last one if they are unchanged. */
    async function handlePagePreview(): Promise<void> {
        const params = buildParams();
        const settings = pdfSettings(params);
        if (isCachedPdfFor(lastPdfRef.current, settings, options)) {
            setPagePreview({ file: lastPdfRef.current.file });
            return;
        }

        pagePreviewAbortRef.current?.abort();
        const controller = new AbortController();
        pagePreviewAbortRef.current = controller;
        const coverImage = options.coverImage;
        setPagePreview({ file: null });
        try {
            params.delete('format');
            const file = await requestBookFile(params, 'pdf', controller.signal);
            if (controller.signal.aborted) return;
            if (file) lastPdfRef.current = { settings, coverImage, file };
            setPagePreview(file ? { file } : null);
        } catch (error) {
            if (controller.signal.aborted) return;
            console.error('Book page preview failed:', error);
            setPagePreview(null);
            showMessage('error', t('bookExportError'));
        }
    }

    function closePagePreview(): void {
        pagePreviewAbortRef.current?.abort();
        pagePreviewAbortRef.current = null;
        setPagePreview(null);
    }

    function downloadPagePreview(): void {
        if (pagePreview?.file) saveBookFile(pagePreview.file);
    }

    async function handlePreview(): Promise<void> {
        try {
            const response = await authFetch(`/api/books/preview?${buildParams()}`);
            if (!response.ok) {
                showMessage('error', await failureMessage(response, 'bookPreviewError'));
                return;
            }
            setPreview(await response.json());
        } catch (error) {
            console.error('Book preview failed:', error);
            showMessage('error', t('bookPreviewError'));
        }
    }

    async function handleDownload(): Promise<void> {
        const params = buildParams();
        const settings = pdfSettings(params);
        if (options.format === 'pdf' && isCachedPdfFor(lastPdfRef.current, settings, options)) {
            saveBookFile(lastPdfRef.current.file);
            return;
        }

        setAction('download');
        try {
            const coverImage = options.coverImage;
            const file = await requestBookFile(params, options.format);
            if (!file) return;
            if (options.format === 'pdf') lastPdfRef.current = { settings, coverImage, file };
            saveBookFile(file);
        } catch (error) {
            console.error('Book export failed:', error);
            showMessage('error', t('bookExportError'));
        } finally {
            setAction(null);
        }
    }

    async function handleUpload(): Promise<void> {
        if (!selectedCloudProvider) return;

        setAction('upload');
        try {
            const params = buildParams();
            params.set('provider', selectedCloudProvider);
            const response = await authFetch(`/api/books/upload?${params}`, {
                method: 'POST',
                body: buildCoverBody(),
            });
            if (!response.ok) {
                showMessage('error', await failureMessage(response, 'bookCloudUploadError'));
                return;
            }

            const file = await response.json() as CloudFileInfo;
            showMessage('success', t('bookCloudUploadSuccess', { name: file.name }), 3000);
        } catch (error) {
            console.error('Book cloud upload failed:', error);
            showMessage('error', t('bookCloudUploadError'));
        } finally {
            setAction(null);
        }
    }

    async function handleCreateVersion(): Promise<void> {
        setAction('version');
        try {
            const response = await authFetch(`/api/books/versions?${buildParams()}`, {
                method: 'POST',
                body: buildCoverBody(),
            });
            if (!response.ok) {
                showMessage('error', await failureMessage(response, 'bookVersionSaveError'));
                return;
            }
            const version = await response.json() as BookVersionData;
            versionRequestRef.current += 1;
            setVersions((current) => [version, ...current]);
            showMessage('success', t('bookVersionSaved', { version: version.versionNumber }), 3000);
        } catch (error) {
            console.error('Book version save failed:', error);
            showMessage('error', t('bookVersionSaveError'));
        } finally {
            setAction(null);
        }
    }

    async function handleVersionDownload(version: BookVersionData): Promise<void> {
        setDownloadingVersionId(version.id);
        try {
            const response = await authFetch(`/api/books/versions/${version.id}/download`);
            if (!response.ok) {
                showMessage('error', t('bookVersionDownloadError'));
                return;
            }
            downloadBlob(await response.blob(), version.filename);
        } catch (error) {
            console.error('Book version download failed:', error);
            showMessage('error', t('bookVersionDownloadError'));
        } finally {
            setDownloadingVersionId(null);
        }
    }

    return {
        action,
        aiOn,
        changeOption,
        closePagePreview,
        cloudProvider: selectedCloudProvider,
        downloadPagePreview,
        downloadingVersionId,
        handleCreateVersion,
        handleDownload,
        handlePagePreview,
        handlePreview,
        handleUpload,
        handleVersionDownload,
        options,
        pagePreview,
        pickedEntries: sourceData.pickedEntries,
        preview,
        savedSearches: sourceData.savedSearches,
        setCloudProvider,
        sourceNote: describeBookStart(initialStart, options, t),
        sourceReady,
        pickVersionEntries,
        versions,
    };
}
