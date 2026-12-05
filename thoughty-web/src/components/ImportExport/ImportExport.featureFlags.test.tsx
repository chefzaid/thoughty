import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import ImportExport from './ImportExport';
import { withFeatureFlags } from '../../test/featureFlags';
import { getTranslation } from '../../utils/translations';

vi.mock('../../contexts/AuthContext', () => ({
    useAuth: () => ({ authFetch: (...args: Parameters<typeof fetch>) => globalThis.fetch(...args) }),
}));

const mockCloudSyncService = {
    getStatus: vi.fn(),
    getSchedules: vi.fn(),
};

vi.mock('../../hooks/useAppState', () => ({
    useApiServices: () => ({ cloudSyncService: mockCloudSyncService }),
}));

const FORMAT_CONFIG = {
    entrySeparator: '-'.repeat(80),
    sameDaySeparator: '*'.repeat(80),
    datePrefix: '---',
    dateSuffix: '--',
    dateFormat: 'YYYY-MM-DD',
    tagOpenBracket: '[',
    tagCloseBracket: ']',
    tagSeparator: ',',
};

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);

describe('ImportExport with the book converter and cloud sync switched off', () => {
    beforeEach(() => {
        globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => FORMAT_CONFIG });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('says so in their sections, offers no book route, and asks nothing of the cloud API', async () => {
        render(
            <ImportExport theme="dark" t={t} diaryId={null} diaryName="Personal" initialSection="book" />,
            { wrapper: withFeatureFlags({ bookConverter: false, cloudSync: false }) },
        );

        const bookSection = (await screen.findByRole('heading', { level: 2, name: t('book') })).closest('section') as HTMLElement;
        expect(within(bookSection).getByRole('note')).toHaveTextContent('The book converter is turned off for now');
        const cloudSection = screen.getByRole('heading', { level: 2, name: t('cloudSync') }).closest('section') as HTMLElement;
        expect(within(cloudSection).getByRole('note')).toHaveTextContent('Cloud sync is turned off for now');
        const routes = screen.getByRole('navigation', { name: t('importExport') });
        expect(within(routes).queryByRole('button', { name: t('book') })).not.toBeInTheDocument();
        expect(within(routes).getByRole('button', { name: t('export') })).toBeInTheDocument();
        expect(mockCloudSyncService.getStatus).not.toHaveBeenCalled();
        expect(mockCloudSyncService.getSchedules).not.toHaveBeenCalled();
        expect((globalThis.fetch as Mock).mock.calls.map(([url]) => String(url)).filter((url) => url.startsWith('/api/books'))).toEqual([]);
    });
});

/** A shared diary picked (ADR 0026, slice 4): its owner exports it whole, a co-writer their own entries of it. */
describe('ImportExport of a shared diary', () => {
    beforeEach(() => {
        globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => FORMAT_CONFIG });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('tells its owner what goes into the whole diary’s exports and books, and a co-writer that theirs hold their own entries', async () => {
        const flags = { wrapper: withFeatureFlags({ bookConverter: false, cloudSync: false }) };
        const { unmount } = render(<ImportExport theme="dark" t={t} diaryId={4} diaryName="Family" sharedDiaryRole="owner" />, flags);
        expect(await screen.findByText(/You own Family: its exports and books hold every member’s entries that you can read/)).toHaveAttribute('role', 'note');
        unmount();

        render(<ImportExport theme="light" t={t} diaryId={4} diaryName="Family" sharedDiaryRole="coWriter" />, flags);
        const note = await screen.findByText(/Only your own entries of Family go into its exports and books/);
        expect(note).toHaveTextContent('Entries you import into Family are yours and start private, like the others you write there.');
    });
});


/** Export and Import are full-width boxes, stacked like the sections after them, not two columns. */
describe('ImportExport layout', () => {
    beforeEach(() => {
        globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => FORMAT_CONFIG });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('places Export, then Import, beside the later sections in the page itself', async () => {
        const { container } = render(
            <ImportExport theme="dark" t={t} diaryId={null} diaryName="Personal" />,
            { wrapper: withFeatureFlags({ bookConverter: false, cloudSync: false }) },
        );
        await screen.findByRole('heading', { level: 2, name: t('export') });

        const page = container.querySelector('.import-export') as HTMLElement;
        const sectionIds = Array.from(page.children)
            .filter((child) => child.tagName === 'SECTION')
            .map((section) => section.id || section.className);
        expect(sectionIds.slice(0, 3)).toEqual(['export-section', 'import-section', 'book-section']);
        expect(page.querySelector('.io-grid')).toBeNull();
    });
});
