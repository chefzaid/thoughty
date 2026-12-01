import { describe, it, expect, vi, beforeEach, afterEach, Mock } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import ThoughtOfTheDay from './ThoughtOfTheDay';
import { createTestQueryClient } from '../../test/queryClient';

vi.mock('../../contexts/AuthContext', () => {
    const authFetch = (...args: Parameters<typeof fetch>) => globalThis.fetch(...args);
    return {
        useAuth: () => ({ authFetch })
    };
});

// The weekly reflection has its own spec
vi.mock('./WeeklyReflectionSection', () => ({ default: () => null }));

vi.mock('../EntryContentRenderer/EntryContentRenderer', () => ({
    default: ({ content }: { content: string }) => <div data-testid="entry-content">{content}</div>
}));

const mockT = (key: string): string => key;

describe('ThoughtOfTheDay', () => {
    beforeEach(() => {
        globalThis.fetch = vi.fn();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('renders nothing when closed', () => {
        render(<ThoughtOfTheDay isOpen={false} onClose={vi.fn()} theme="dark" t={mockT} />);
        expect(screen.queryByText('highlightsTitle')).not.toBeInTheDocument();
    });

    it('renders highlights when open', async () => {
        (globalThis.fetch as Mock).mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                randomEntry: {
                    id: 1,
                    date: '2024-01-01',
                    content: 'Hello',
                    diary_name: 'Personal',
                    diary_icon: '📓',
                    tags: ['tag1'],
                    index: 0
                },
                onThisDay: {
                    '1': [
                        { id: 2, date: '2023-01-01', content: 'Past', diary_name: 'Work', diary_icon: '💼', index: 1, title: 'New Year walk' }
                    ]
                }
            })
        });

        render(<ThoughtOfTheDay isOpen={true} onClose={vi.fn()} theme="dark" t={mockT} />);

        await waitFor(() => {
            expect(screen.getByText('randomThought')).toBeInTheDocument();
            expect(screen.getByText('onThisDay')).toBeInTheDocument();
            expect(screen.getByText('Hello')).toBeInTheDocument();
        });
        expect(screen.getByText('New Year walk')).toHaveClass('entry-title');
    });

    it('says who wrote a shared diary’s random entry and memories, and opens them by their permalink', async () => {
        const ben = { id: 3, username: 'ben', avatarUrl: null, you: false, formerMember: false };
        (globalThis.fetch as Mock).mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                randomEntry: { id: 31, date: '2024-01-01', index: 1, content: 'Ben flew the kite', author: ben },
                onThisDay: {
                    '1': [
                        { id: 32, date: '2023-01-01', index: 1, content: 'Mine', author: { ...ben, id: 7, username: 'me', you: true } },
                        { id: 33, date: '2023-01-01', index: 2, content: 'Not shared' },
                    ],
                },
            }),
        });
        const onNavigateToEntry = vi.fn();
        const onOpenEntry = vi.fn();
        const onClose = vi.fn();
        const t = (key: string, params?: Record<string, string | number>) => (params ? `${key}:${Object.values(params).join(',')}` : key);

        render(<ThoughtOfTheDay isOpen={true} onClose={onClose} theme="dark" t={t} onNavigateToEntry={onNavigateToEntry} onOpenEntry={onOpenEntry} />);

        expect(await screen.findByText('sharedDiaryWrittenBy:ben')).toBeInTheDocument();
        expect(screen.getByText('sharedDiaryWrittenByYou')).toBeInTheDocument();
        expect(screen.getAllByText(/sharedDiaryWrittenBy/)).toHaveLength(2);

        // Another member's entry is numbered among theirs: it opens by its permalink, in its shared diary
        fireEvent.click(screen.getByRole('button', { name: /Ben flew the kite/ }));
        expect(onOpenEntry).toHaveBeenCalledWith(31);
        expect(onClose).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole('button', { name: /Not shared/ }));
        expect(onNavigateToEntry).toHaveBeenCalledWith('2023-01-01', 2, null);
        expect(onOpenEntry).toHaveBeenCalledTimes(1);
    });

    it('shows newly opened time capsules first, with the day they were sealed, and opens them', async () => {
        (globalThis.fetch as Mock).mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                randomEntry: null,
                onThisDay: {},
                openedCapsules: [
                    { entry: { id: 9, date: '2025-10-27', index: 1, content: 'Dear future me', title: 'A letter' }, sealed_at: '2025-10-27T12:00:00Z', opened_at: '2026-10-27T07:00:00Z', opened_early: false },
                    { entry: { id: 10, date: '2026-01-02', index: 2, content: 'Too curious' }, sealed_at: '2026-01-02T12:00:00Z', opened_at: '2026-10-26T07:00:00Z', opened_early: true },
                ],
            }),
        });
        const onNavigateToEntry = vi.fn();
        const onClose = vi.fn();
        const t = (key: string, params?: Record<string, string | number>) => (params ? `${key}:${Object.values(params).join(',')}` : key);

        render(<ThoughtOfTheDay isOpen={true} onClose={onClose} theme="light" t={t} language="fr" onNavigateToEntry={onNavigateToEntry} />);

        expect(await screen.findByText('timeCapsuleHighlightsTitle')).toBeInTheDocument();
        expect(screen.getByText('A letter')).toBeInTheDocument();
        expect(screen.getByText('timeCapsuleSealedOn:27 octobre 2025')).toBeInTheDocument();
        expect(screen.getAllByText(/timeCapsuleOpenedEarly/)).toHaveLength(1);
        expect(screen.queryByText('noHighlights')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /2025-10-27/ }));
        expect(onNavigateToEntry).toHaveBeenCalledWith('2025-10-27', 1, null);
        expect(onClose).toHaveBeenCalled();
    });

    it('shows the birthdays of the day after the opened capsules and before the random entry, and closes on a person', async () => {
        const capsule = { id: 9, date: '2025-10-27', index: 1, content: 'Dear future me' };
        const latest = { id: 11, date: '2026-03-01', index: 1, content: 'Tea with @Marie' };
        (globalThis.fetch as Mock).mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                randomEntry: { id: 12, date: '2024-01-01', index: 1, content: 'Hello' },
                onThisDay: {},
                openedCapsules: [{ entry: capsule, sealed_at: '2025-10-27T12:00:00Z', opened_at: '2026-10-27T07:00:00Z', opened_early: false }],
                rereadReminders: [],
                personDates: [{ id: 5, name: 'Marie', date: { kind: 'birthday', label: null, month: 3, day: 14, year: 1992 }, years: 34, entryCount: 2, latestEntry: latest }],
            }),
        });
        const onNavigateToEntry = vi.fn();
        const onClose = vi.fn();

        render(<MemoryRouter><ThoughtOfTheDay isOpen={true} onClose={onClose} theme="dark" t={mockT} onNavigateToEntry={onNavigateToEntry} /></MemoryRouter>);

        expect(await screen.findByText('personDatesHighlightsTitle')).toBeInTheDocument();
        const titles = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
        expect(titles).toEqual(['timeCapsuleHighlightsTitle', 'personDatesHighlightsTitle', 'randomThought']);
        fireEvent.click(screen.getByRole('button', { name: /Tea with @Marie/ }));
        expect(onNavigateToEntry).toHaveBeenCalledWith('2026-03-01', 1, null);
        fireEvent.click(screen.getByRole('link', { name: 'personMentionTitle' }));
        expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('shows the people due a reach-out after the birthdays, and closes on a person', async () => {
        const latest = { id: 11, date: '2026-03-01', index: 1, content: 'Tea with @Marie' };
        (globalThis.fetch as Mock).mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                randomEntry: null,
                onThisDay: {},
                openedCapsules: [],
                rereadReminders: [],
                personDates: [{ id: 5, name: 'Marie', date: { kind: 'birthday', label: null, month: 3, day: 14, year: null }, years: null, entryCount: 1, latestEntry: latest }],
                reachOuts: [{ id: 6, name: 'Paul', reachOutDays: 30, lastContactOn: null, lastMentionedOn: '2026-01-01', daysSince: 72 }],
            }),
        });
        const onClose = vi.fn();

        render(
            <QueryClientProvider client={createTestQueryClient()}>
                <MemoryRouter><ThoughtOfTheDay isOpen={true} onClose={onClose} theme="light" t={mockT} /></MemoryRouter>
            </QueryClientProvider>,
        );

        expect(await screen.findByText('reachOutHighlightsTitle')).toBeInTheDocument();
        const titles = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
        expect(titles).toEqual(['personDatesHighlightsTitle', 'reachOutHighlightsTitle']);
        expect(screen.queryByText('noHighlights')).not.toBeInTheDocument();
        fireEvent.click(screen.getAllByRole('link', { name: 'personMentionTitle' })[1]!);
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('shows empty state when no highlights', async () => {
        (globalThis.fetch as Mock).mockResolvedValueOnce({
            ok: true,
            json: async () => ({ randomEntry: null, onThisDay: {} })
        });

        render(<ThoughtOfTheDay isOpen={true} onClose={vi.fn()} theme="dark" t={mockT} />);

        await waitFor(() => {
            expect(screen.getByText('noHighlights')).toBeInTheDocument();
        });
    });

    it('handles fetch error', async () => {
        (globalThis.fetch as Mock).mockResolvedValueOnce({ ok: false });

        render(<ThoughtOfTheDay isOpen={true} onClose={vi.fn()} theme="dark" t={mockT} />);

        await waitFor(() => {
            expect(screen.getByText('highlightsError')).toBeInTheDocument();
        });
    });

    it('refreshes highlights', async () => {
        const mockHighlights = {
            randomEntry: { id: 1, date: '2024-01-01', content: 'Random', tags: [], index: 1 },
            onThisDay: {}
        };
        (globalThis.fetch as Mock)
            .mockResolvedValueOnce({ ok: true, json: async () => mockHighlights })
            .mockResolvedValueOnce({ ok: true, json: async () => mockHighlights });

        render(<ThoughtOfTheDay isOpen={true} onClose={vi.fn()} theme="dark" t={mockT} />);

        await waitFor(() => {
            expect(screen.getByTitle('randomize')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTitle('randomize'));

        await waitFor(() => {
            expect(globalThis.fetch).toHaveBeenCalledTimes(2);
        });
    });

    it('calls onClose on overlay click and Escape', async () => {
        (globalThis.fetch as Mock).mockResolvedValueOnce({ ok: true, json: async () => ({ randomEntry: null, onThisDay: {} }) });
        const onClose = vi.fn();

        const { container } = render(<ThoughtOfTheDay isOpen={true} onClose={onClose} theme="dark" t={mockT} />);

        await waitFor(() => {
            expect(container.querySelector('.thought-of-day-overlay')).toBeTruthy();
        });

        const overlay = container.querySelector('.thought-of-day-overlay');
        if (overlay) {
            fireEvent.click(overlay);
        }
        fireEvent.keyDown(document, { key: 'Escape' });

        expect(onClose).toHaveBeenCalled();
    });

    it('navigates to entry on click', async () => {
        (globalThis.fetch as Mock).mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                randomEntry: {
                    id: 1,
                    date: '2024-01-01T00:00:00.000Z',
                    content: 'Hello',
                    diary_name: 'Personal',
                    diary_icon: '📓',
                    tags: [],
                    index: 3
                },
                onThisDay: {}
            })
        });

        const onClose = vi.fn();
        const onNavigateToEntry = vi.fn();
        render(
            <ThoughtOfTheDay
                isOpen={true}
                onClose={onClose}
                onNavigateToEntry={onNavigateToEntry}
                theme="dark"
                t={mockT}
            />
        );

        await waitFor(() => {
            expect(screen.getByText('Hello')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('button', { name: /Hello/ }));

        expect(onNavigateToEntry).toHaveBeenCalledWith('2024-01-01', 3, null);
        expect(onClose).toHaveBeenCalled();
    });
});
