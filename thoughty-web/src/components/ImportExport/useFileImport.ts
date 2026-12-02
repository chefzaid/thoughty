import { useState, type ChangeEvent } from 'react';
import type { AuthFetchFunction } from '../../services/api/base';
import { readApiErrorMessage } from '../../services/api/base';
import type { TranslationFunction } from '../../types';
import { currentAppLimits } from '../../utils/appLimits';
import type { Language } from '../../utils/translations';
import { importSummary, type ImportResult } from './importSummary';
import type { MessageState, PreviewData } from './ImportExport.types';

const MIB = 1024 * 1024;

/** The file waiting for **Import Entries**: the text of a text, JSON, Markdown or CSV file, or a Markdown archive. */
type PendingImport =
    | { readonly kind: 'text'; readonly content: string; readonly format?: 'csv' }
    | { readonly kind: 'archive'; readonly file: File };

/** A Thoughty Markdown archive, by its name or type: it goes to the archive routes as it is, its files with it. */
export function isArchiveFile(file: File): boolean {
    return /\.zip$/i.test(file.name) || file.type === 'application/zip' || file.type === 'application/x-zip-compressed';
}

interface UseFileImportOptions {
    readonly authFetch: AuthFetchFunction;
    readonly diaryId?: number | null;
    readonly language: Language;
    readonly t: TranslationFunction;
    readonly showMessage: (type: MessageState['type'], text: string, durationMs?: number) => void;
    /** Shows the import summary, which stays until the next message. */
    readonly showSummary: (text: string) => void;
}

/**
 * The file import of the Import section: a text file (TXT, JSON, Markdown, or Thoughty's CSV export) is read here and
 * its text sent to `/api/io/preview` and `/api/io/import`; a Thoughty Markdown archive (`.zip`) is sent whole, within
 * the limit in effect (`importArchiveMb`), to `/api/io/archive/preview` and `/api/io/archive/import`, which attach its
 * files again. Both show the same preview (entries, duplicates, and the archive's files) and summary.
 */
export function useFileImport({ authFetch, diaryId, language, t, showMessage, showSummary }: UseFileImportOptions) {
    const [preview, setPreview] = useState<PreviewData | null>(null);
    const [pending, setPending] = useState<PendingImport | null>(null);
    const [importing, setImporting] = useState(false);
    const [skipDuplicates, setSkipDuplicates] = useState(true);

    function archiveForm(file: File, fields: Record<string, string>): FormData {
        const form = new FormData();
        if (diaryId) {
            form.append('diaryId', String(diaryId));
        }
        for (const [name, value] of Object.entries(fields)) {
            form.append(name, value);
        }
        form.append('file', file);
        return form;
    }

    async function requestPreview(request: () => Promise<Response>, next: PendingImport, successText?: string): Promise<void> {
        setPending(next);
        try {
            const response = await request();
            if (!response.ok) {
                showMessage('error', t(await readApiErrorMessage(response, 'previewError')));
                return;
            }
            setPreview(await response.json());
            if (successText) {
                showMessage('success', successText);
            }
        } catch (error) {
            console.error('Preview failed:', error);
            showMessage('error', t('previewError'));
        }
    }

    /** Previews the text of a file, from the computer or a cloud folder; `format` says a `.csv` file must be Thoughty's. */
    function previewImportContent(content: string, successText?: string, format?: 'csv'): Promise<void> {
        return requestPreview(
            () => authFetch('/api/io/preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content, diaryId, ...(format && { format }) }),
            }),
            { kind: 'text', content, ...(format && { format }) },
            successText,
        );
    }

    async function previewArchive(file: File): Promise<void> {
        const { importArchiveMb } = currentAppLimits();
        if (file.size > importArchiveMb * MIB) {
            setPreview(null);
            setPending(null);
            showMessage('error', t('importArchiveTooLarge', { importArchiveMb }));
            return;
        }
        await requestPreview(
            () => authFetch('/api/io/archive/preview', { method: 'POST', body: archiveForm(file, {}) }),
            { kind: 'archive', file },
        );
    }

    async function handleFileSelect(event: ChangeEvent<HTMLInputElement>): Promise<void> {
        const file = event.target.files?.[0];
        if (!file) {
            return;
        }
        if (isArchiveFile(file)) {
            await previewArchive(file);
            return;
        }
        try {
            await previewImportContent(await file.text(), undefined, /\.csv$/i.test(file.name) ? 'csv' : undefined);
        } catch (error) {
            console.error('Preview failed:', error);
            showMessage('error', t('previewError'));
        }
    }

    async function handleImport(): Promise<void> {
        if (!pending) {
            return;
        }
        setImporting(true);
        try {
            const response = pending.kind === 'archive'
                ? await authFetch('/api/io/archive/import', {
                    method: 'POST',
                    body: archiveForm(pending.file, { skipDuplicates: String(skipDuplicates) }),
                })
                : await authFetch('/api/io/import', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        content: pending.content,
                        skipDuplicates,
                        diaryId,
                        ...(pending.format && { format: pending.format }),
                    }),
                });
            if (!response.ok) {
                showMessage('error', t(await readApiErrorMessage(response, 'importError')));
                return;
            }
            showSummary(importSummary((await response.json()) as ImportResult, t, language));
            setPreview(null);
            setPending(null);
        } catch (error) {
            console.error('Import failed:', error);
            showMessage('error', t('importError'));
        } finally {
            setImporting(false);
        }
    }

    return { preview, importing, skipDuplicates, setSkipDuplicates, previewImportContent, handleFileSelect, handleImport };
}
