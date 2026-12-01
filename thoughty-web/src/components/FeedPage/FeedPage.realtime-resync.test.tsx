import { useLayoutEffect, type ComponentProps, type ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RealtimeContext, REALTIME_FALLBACK_POLL_MS, type RealtimeChanges } from '../Realtime/realtime';
import type EntryContentRendererType from '../EntryContentRenderer/EntryContentRenderer';
import FeedPage from './FeedPage';
import { FEED_NEW_ENTRIES_POLL_MS } from './useFeedRealtime';

const fetchPublicFeed = vi.fn();
const fetchFollows = vi.fn();
const feedService = { fetchPublicFeed, fetchFollows, fetchComments: vi.fn(), setEntryLike: vi.fn() };

vi.mock('../../hooks/useFeedService', () => ({
  useFeedService: () => feedService,
}));

/** Called as an entry's content mounts, in the commit that shows it, before that commit's effects run. */
let onEntryShown: (() => void) | null = null;

vi.mock('../EntryContentRenderer/EntryContentRenderer', async (importOriginal) => {
  const Real = (await importOriginal<{ default: typeof EntryContentRendererType }>()).default;
  return {
    default: function ProbedRenderer(props: ComponentProps<typeof EntryContentRendererType>) {
      useLayoutEffect(() => {
        onEntryShown?.();
      }, []);
      return <Real {...props} />;
    },
  };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, username: 'Me' } }),
}));

const t = (key: string, params?: Record<string, string | number>) => (params ? `${key} ${Object.values(params).join(' ')}` : key);

const entry = (id: number, hour: number) => ({
  id,
  date: '2026-08-01',
  index: 1,
  tags: [],
  content: `Entry ${id}`,
  format: 'plain' as const,
  createdAt: `2026-08-01T${String(hour).padStart(2, '0')}:00:00.000Z`,
  commentCount: 0,
  likeCount: 0,
  liked: false,
  author: { id: 2, username: 'Ada', avatarUrl: null, isFollowed: true },
});

const page = (entries: ReturnType<typeof entry>[]) => ({
  data: { entries, total: entries.length, page: 1, totalPages: 1, hasMore: false },
  error: null,
});

/** The feed's pages by tab, and what the one-entry check of the Following tab answers. */
function serve(pages: { shown: ReturnType<typeof entry>[]; newest: ReturnType<typeof entry>[] }) {
  fetchPublicFeed.mockImplementation((scope: string, _page: number, limit: number) => Promise.resolve(
    page(scope === 'following' && limit === 1 ? pages.newest : pages.shown),
  ));
}

const changes = (changed: Partial<RealtimeChanges>): RealtimeChanges => ({
  resync: false, conversations: new Set(), activity: false, entries: new Set(), feed: false, diaries: new Set(), ...changed,
});

const checks = () => fetchPublicFeed.mock.calls.filter(([scope, , limit]) => scope === 'following' && limit === 1);

describe('FeedPage after a resync or a slow poll', () => {
  let listeners: Set<(changes: RealtimeChanges) => void>;
  const push = async (changed: Partial<RealtimeChanges>) => {
    await act(async () => {
      for (const listener of listeners) listener(changes(changed));
    });
  };
  const wrapper = (connected = true) => function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    const subscribe = (listener: (changed: RealtimeChanges) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    return <RealtimeContext value={{ connected, subscribe }}>{children}</RealtimeContext>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    onEntryShown = null;
    listeners = new Set();
    fetchFollows.mockResolvedValue({ data: { following: [], topics: [], followers: [], followerCount: 0 }, error: null });
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  });

  it('offers an entry published while the socket was closed, and nothing when the newest one already shows', async () => {
    const pages = { shown: [entry(1, 9)], newest: [entry(1, 9)] };
    serve(pages);
    render(<FeedPage t={t} />, { wrapper: wrapper() });
    await screen.findByText('Entry 1');

    // The resync of a socket opening: nothing new
    await push({ resync: true });
    await waitFor(() => expect(checks()).toHaveLength(1));
    expect(fetchPublicFeed).toHaveBeenLastCalledWith('following', 1, 1);
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();

    pages.newest = [entry(2, 10)];
    await push({ resync: true });
    expect(await screen.findByText('feedNewEntries')).toBeInTheDocument();
    expect(screen.queryByText('Entry 2')).not.toBeInTheDocument();

    // Already offered: no more checks until it is shown
    await push({ resync: true });
    expect(checks()).toHaveLength(2);

    pages.shown = [entry(2, 10), entry(1, 9)];
    fireEvent.click(screen.getByRole('button', { name: 'feedShowNewEntries' }));
    expect(await screen.findByText('Entry 2')).toBeInTheDocument();
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();
  });

  it('checks a resync that arrives as the first page shows, before the feed has read it', async () => {
    serve({ shown: [entry(1, 9)], newest: [entry(2, 10)] });
    // The socket's resync lands in the commit that shows the first page, before the hook has seen its entries
    onEntryShown = () => {
      onEntryShown = null;
      for (const listener of listeners) listener(changes({ resync: true }));
    };
    render(<FeedPage t={t} />, { wrapper: wrapper() });

    expect(await screen.findByText('feedNewEntries')).toBeInTheDocument();
    expect(checks()).toHaveLength(1);
  });

  it('offers nothing for an entry older than the newest one shown, or shown further down', async () => {
    const pages = { shown: [entry(3, 12), entry(1, 9)], newest: [entry(2, 11)] };
    serve(pages);
    render(<FeedPage t={t} />, { wrapper: wrapper() });
    await screen.findByText('Entry 3');

    // The community tab's newest entry is by a writer the reader does not follow, and newer
    await push({ resync: true });
    await waitFor(() => expect(checks()).toHaveLength(1));

    pages.newest = [entry(1, 9)];
    await push({ resync: true });
    await waitFor(() => expect(checks()).toHaveLength(2));

    // A failed check offers nothing either
    fetchPublicFeed.mockResolvedValueOnce({ data: null, error: 'feedLoadError' });
    await push({ resync: true });
    await waitFor(() => expect(checks()).toHaveLength(3));
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('checks a resync that came before the first page once it shows, and never offers what it shows', async () => {
    let answer: (value: ReturnType<typeof page>) => void = () => undefined;
    fetchPublicFeed.mockImplementationOnce(() => new Promise((resolve) => {
      answer = resolve;
    }));
    serve({ shown: [entry(2, 10)], newest: [entry(2, 10)] });
    render(<FeedPage t={t} />, { wrapper: wrapper() });

    // The socket opens before the first page has answered: nothing to compare with yet
    await push({ resync: true });
    expect(checks()).toHaveLength(0);
    await act(async () => answer(page([entry(2, 10)])));
    await waitFor(() => expect(checks()).toHaveLength(1));
    expect(screen.getByText('Entry 2')).toBeInTheDocument();
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();

    // Only once: the next resync checks again
    await push({ resync: true });
    await waitFor(() => expect(checks()).toHaveLength(2));
  });

  it('offers an entry published while the first page loaded, and one to a feed that loaded empty', async () => {
    let answer: (value: ReturnType<typeof page>) => void = () => undefined;
    fetchPublicFeed.mockImplementationOnce(() => new Promise((resolve) => {
      answer = resolve;
    }));
    serve({ shown: [], newest: [entry(2, 10)] });
    render(<FeedPage t={t} />, { wrapper: wrapper() });

    await push({ resync: true });
    await act(async () => answer(page([entry(1, 9)])));
    expect(await screen.findByText('feedNewEntries')).toBeInTheDocument();
    expect(screen.queryByText('Entry 2')).not.toBeInTheDocument();
    expect(checks()).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'feedShowNewEntries' }));
    expect(await screen.findByText('feedEmptyCommunity')).toBeInTheDocument();
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();
    await push({ resync: true });
    expect(await screen.findByText('feedNewEntries')).toBeInTheDocument();
  });

  it('checks only on a tab that shows followed writers, unfiltered, and drops an answer for another tab', async () => {
    serve({ shown: [entry(1, 9)], newest: [entry(2, 10)] });
    const { rerender } = render(<FeedPage t={t} />, { wrapper: wrapper() });
    await screen.findByText('Entry 1');

    fireEvent.click(screen.getByRole('button', { name: 'feedMine' }));
    await waitFor(() => expect(fetchPublicFeed).toHaveBeenLastCalledWith('mine', 1, 10, {}));
    await screen.findByText('Entry 1');
    await push({ resync: true });
    expect(checks()).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'feedFollowing' }));
    await screen.findByText('Entry 1');
    rerender(<FeedPage t={t} filters={{ tag: 'walks' }} />);
    await waitFor(() => expect(fetchPublicFeed).toHaveBeenLastCalledWith('following', 1, 10, { tag: 'walks' }));
    await screen.findByText('Entry 1');
    await push({ resync: true });
    expect(checks()).toHaveLength(0);

    // The answer comes after the reader opened a tab that already shows the entry
    rerender(<FeedPage t={t} />);
    await screen.findByText('Entry 1');
    fireEvent.click(screen.getByRole('button', { name: 'feedCommunity' }));
    await waitFor(() => expect(fetchPublicFeed).toHaveBeenLastCalledWith('community', 1, 10, {}));
    await screen.findByText('Entry 1');
    let answer: (value: ReturnType<typeof page>) => void = () => undefined;
    fetchPublicFeed.mockImplementationOnce(() => new Promise((resolve) => {
      answer = resolve;
    }));
    await push({ resync: true });
    expect(checks()).toHaveLength(1);
    fetchPublicFeed.mockResolvedValueOnce(page([entry(2, 10), entry(1, 9)]));
    fireEvent.click(screen.getByRole('button', { name: 'feedFollowing' }));
    expect(await screen.findByText('Entry 2')).toBeInTheDocument();
    await act(async () => answer(page([entry(2, 10)])));
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();
  });

  it.each([
    [true, REALTIME_FALLBACK_POLL_MS],
    [false, FEED_NEW_ENTRIES_POLL_MS],
  ])('polls for them (socket open: %s), only while the page is in front', async (connected, pollMs) => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    serve({ shown: [entry(1, 9)], newest: [entry(2, 10)] });
    render(<FeedPage t={t} />, { wrapper: wrapper(connected) });
    await screen.findByText('Entry 1');

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    await act(async () => {
      vi.advanceTimersByTime(pollMs);
    });
    expect(checks()).toHaveLength(0);

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    await act(async () => {
      vi.advanceTimersByTime(pollMs - 1);
    });
    expect(checks()).toHaveLength(0);
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(checks()).toHaveLength(1);
    expect(await screen.findByText('feedNewEntries')).toBeInTheDocument();
  });
});
