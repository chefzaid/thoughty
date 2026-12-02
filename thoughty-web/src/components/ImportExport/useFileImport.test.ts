import { act, renderHook } from '@testing-library/react';
import type { ChangeEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_APP_LIMITS, setAppLimits } from '../../utils/appLimits';
import { getTranslation } from '../../utils/translations';
import { isArchiveFile, useFileImport } from './useFileImport';

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as Response;
const refused = (code: string) => ({ ok: false, status: 400, json: async () => ({ statusCode: 400, code, message: code }) }) as Response;
const imported = { success: true, importedCount: 2, skippedCount: 0, totalProcessed: 2, alsoInLinkedCount: 0, alsoInSkippedCount: 0, createdDiaries: [] };

/** A chosen file; jsdom's has no `text()`, which the browser's has. */
function fileOf(name: string, content: string, type = ''): File {
    const file = new File([content], name, { type });
    Object.defineProperty(file, 'text', { value: async () => content });
    return file;
}

function choose(file: File) {
    return { target: { files: [file] } } as unknown as ChangeEvent<HTMLInputElement>;
}

function setup(diaryId: number | null = 7) {
    const authFetch = vi.fn<(url: string, options?: RequestInit) => Promise<Response>>();
    const showMessage = vi.fn();
    const showSummary = vi.fn();
    const hook = renderHook(() => useFileImport({ authFetch, diaryId, language: 'en', t, showMessage, showSummary }));
    return { authFetch, showMessage, showSummary, hook };
}

describe('useFileImport', () => {
    afterEach(() => setAppLimits(DEFAULT_APP_LIMITS));

    it('sends a CSV file’s text as CSV, so the API requires Thoughty’s header, to preview and to import', async () => {
        const { authFetch, showSummary, hook } = setup();
        authFetch.mockResolvedValueOnce(ok({ totalCount: 2, duplicateCount: 0 })).mockResolvedValueOnce(ok(imported));

        await act(() => hook.result.current.handleFileSelect(choose(fileOf('journal.CSV', 'date,index\n'))));
        expect(hook.result.current.preview).toEqual({ totalCount: 2, duplicateCount: 0 });
        expect(authFetch).toHaveBeenLastCalledWith('/api/io/preview', expect.objectContaining({
            body: JSON.stringify({ content: 'date,index\n', diaryId: 7, format: 'csv' }),
        }));

        await act(() => hook.result.current.handleImport());
        expect(authFetch).toHaveBeenLastCalledWith('/api/io/import', expect.objectContaining({
            body: JSON.stringify({ content: 'date,index\n', skipDuplicates: true, diaryId: 7, format: 'csv' }),
        }));
        expect(showSummary).toHaveBeenCalledWith('Successfully imported 2 entries (0 duplicates skipped)');
        expect(hook.result.current.preview).toBeNull();
    });

    it('sends a Markdown archive whole, with the diary and the duplicate choice, and sums up its files', async () => {
        const { authFetch, showSummary, hook } = setup();
        authFetch
            .mockResolvedValueOnce(ok({ totalCount: 2, duplicateCount: 1, fileCount: 3 }))
            .mockResolvedValueOnce(ok({ ...imported, attachedCount: 3, attachmentsSkippedCount: 0 }));
        const archive = fileOf('thoughty_all_diaries_2026-12-02.zip', 'PK', 'application/zip');

        await act(() => hook.result.current.handleFileSelect(choose(archive)));
        expect(hook.result.current.preview).toEqual({ totalCount: 2, duplicateCount: 1, fileCount: 3 });
        const [previewUrl, previewInit] = authFetch.mock.calls[0]!;
        expect(previewUrl).toBe('/api/io/archive/preview');
        const previewForm = previewInit?.body as FormData;
        expect(previewForm.get('diaryId')).toBe('7');
        expect(previewForm.get('file')).toBeInstanceOf(File);
        expect(previewForm.has('skipDuplicates')).toBe(false);

        act(() => hook.result.current.setSkipDuplicates(false));
        await act(() => hook.result.current.handleImport());
        const [importUrl, importInit] = authFetch.mock.calls[1]!;
        expect(importUrl).toBe('/api/io/archive/import');
        expect((importInit?.body as FormData).get('skipDuplicates')).toBe('false');
        expect(showSummary).toHaveBeenCalledWith('Successfully imported 2 entries (0 duplicates skipped). 3 files attached again.');
    });

    it('refuses an archive over the limit in effect before sending it, and sends none of the diary for All Diaries', async () => {
        const { authFetch, showMessage, hook } = setup(null);
        setAppLimits({ ...DEFAULT_APP_LIMITS, importArchiveMb: 5 });
        const big = fileOf('thoughty.zip', 'PK');
        Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 });

        await act(() => hook.result.current.handleFileSelect(choose(big)));
        expect(authFetch).not.toHaveBeenCalled();
        expect(showMessage).toHaveBeenCalledWith('error', 'This ZIP file is larger than 5 MB, the most an archive import takes. Export one diary at a time.');

        authFetch.mockResolvedValueOnce(ok({ totalCount: 1, duplicateCount: 0, fileCount: 0 }));
        await act(() => hook.result.current.handleFileSelect(choose(fileOf('small.zip', 'PK'))));
        expect((authFetch.mock.calls[0]![1]?.body as FormData).has('diaryId')).toBe(false);
    });

    it('says why the API refused a file, and keeps nothing to import', async () => {
        const { authFetch, showMessage, hook } = setup();
        authFetch.mockResolvedValueOnce(refused('IMPORT_ARCHIVE_UNSAFE')).mockResolvedValueOnce(refused('IMPORT_CSV_NOT_THOUGHTY'));

        await act(() => hook.result.current.handleFileSelect(choose(fileOf('evil.zip', 'PK'))));
        expect(showMessage).toHaveBeenLastCalledWith('error', 'This ZIP file holds a path that leads outside its folder, so it was not opened.');
        await act(() => hook.result.current.handleFileSelect(choose(fileOf('bank.csv', 'Date,Amount'))));
        expect(showMessage).toHaveBeenLastCalledWith('error', expect.stringContaining('This CSV file is not a Thoughty export'));
        expect(hook.result.current.preview).toBeNull();
    });

    it('says the import failed when the request does not go through, and ignores an empty choice', async () => {
        const { authFetch, showMessage, hook } = setup();
        await act(() => hook.result.current.handleFileSelect({ target: { files: [] } } as unknown as ChangeEvent<HTMLInputElement>));
        await act(() => hook.result.current.handleImport());
        expect(authFetch).not.toHaveBeenCalled();

        authFetch.mockResolvedValueOnce(ok({ totalCount: 1, duplicateCount: 0, fileCount: 0 })).mockRejectedValueOnce(new Error('offline'));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        await act(() => hook.result.current.handleFileSelect(choose(fileOf('a.zip', 'PK'))));
        await act(() => hook.result.current.handleImport());
        expect(showMessage).toHaveBeenLastCalledWith('error', t('importError'));
        expect(hook.result.current.importing).toBe(false);
    });

    it('recognizes an archive by its extension or its type', () => {
        expect(isArchiveFile(fileOf('export.ZIP', ''))).toBe(true);
        expect(isArchiveFile(fileOf('export', '', 'application/x-zip-compressed'))).toBe(true);
        expect(isArchiveFile(fileOf('journal.md', '', 'text/markdown'))).toBe(false);
    });
});
