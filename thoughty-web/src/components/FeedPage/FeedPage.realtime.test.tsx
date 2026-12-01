import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { QuietModeContext } from '../QuietMode/quietMode';
import { RealtimeContext, type RealtimeChanges } from '../Realtime/realtime';
import FeedPage from './FeedPage';

const fetchPublicFeed = vi.fn();
const fetchFollows = vi.fn();
const fetchComments = vi.fn();
const feedService = { fetchPublicFeed, fetchFollows, fetchComments, setEntryLike: vi.fn() };

vi.mock('../../hooks/useFeedService', () => ({
  useFeedService: () => feedService,
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, username: 'Me' } }),
}));

const t = (key: string, params?: Record<string, string | number>) => (params ? `${key} ${Object.values(params).join(' ')}` : key);

const entry = (id: number, likeCount = 1) => ({
  id,
  date: '2026-08-01',
  index: 1,
  tags: [],
  content: `Entry ${id}`,
  format: 'plain' as const,
  createdAt: '2026-08-01T12:00:00.000Z',
  commentCount: 1,
  likeCount,
  liked: false,
  author: { id: 2, username: 'Ada', avatarUrl: null, isFollowed: true },
});

const page = (entries: ReturnType<typeof entry>[]) => ({
  data: { entries, total: entries.length, page: 1, totalPages: 1, hasMore: false },
  error: null,
});

const comment = (id: number, content: string) => ({
  id,
  content,
  createdAt: `2026-08-01T12:0${id}:00.000Z`,
  author: { id: 3, username: 'Lin', avatarUrl: null },
  canDelete: false,
  likeCount: 0,
  liked: false,
  hidden: false,
  pinned: false,
});

const comments = (...list: ReturnType<typeof comment>[]) => ({
  data: { comments: list, total: list.length, commentPolicy: 'everyone', canComment: true, canModerate: false },
  error: null,
});

const changes = (changed: Partial<RealtimeChanges>): RealtimeChanges => ({
  resync: false, conversations: new Set(), activity: false, entries: new Set(), feed: false, diaries: new Set(), ...changed,
});

describe('FeedPage in real time', () => {
  let listeners: Set<(changes: RealtimeChanges) => void>;
  const push = async (changed: Partial<RealtimeChanges>) => {
    await act(async () => {
      for (const listener of listeners) listener(changes(changed));
    });
  };
  const wrapper = (quiet = false) => function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    const subscribe = (listener: (changed: RealtimeChanges) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    return (
      <QuietModeContext.Provider value={quiet}>
        <RealtimeContext value={{ connected: true, subscribe }}>{children}</RealtimeContext>
      </QuietModeContext.Provider>
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    listeners = new Set();
    fetchFollows.mockResolvedValue({ data: { following: [], topics: [], followers: [], followerCount: 0 }, error: null });
  });

  it.each([false, true])('offers new entries without moving the feed, and shows them on request (quiet mode %s)', async (quiet) => {
    fetchPublicFeed.mockResolvedValueOnce(page([entry(1)])).mockResolvedValue(page([entry(2), entry(1)]));
    render(<FeedPage t={t} />, { wrapper: wrapper(quiet) });
    await screen.findByText('Entry 1');
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();

    await push({ feed: true });

    // Nothing is read until asked, and the banner gives no number
    expect(screen.getByText('feedNewEntries').parentElement).toHaveTextContent(/^feedNewEntriesfeedShowNewEntries$/);
    expect(fetchPublicFeed).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Entry 2')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'feedShowNewEntries' }));

    expect(await screen.findByText('Entry 2')).toBeInTheDocument();
    expect(fetchPublicFeed).toHaveBeenLastCalledWith('community', 1, 10, {});
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'feed' })).toHaveFocus();
  });

  it('offers nothing on a tab without the followed writers, or for a push about something else', async () => {
    fetchPublicFeed.mockResolvedValue(page([entry(1)]));
    render(<FeedPage t={t} />, { wrapper: wrapper() });
    await screen.findByText('Entry 1');

    await push({ entries: new Set([1]), resync: false, activity: true });
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'feedMine' }));
    await waitFor(() => expect(fetchPublicFeed).toHaveBeenLastCalledWith('mine', 1, 10, {}));
    await push({ feed: true });
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();

    // Back on a tab that shows them, the earlier push is not offered either
    fireEvent.click(screen.getByRole('button', { name: 'feedFollowing' }));
    await waitFor(() => expect(fetchPublicFeed).toHaveBeenLastCalledWith('following', 1, 10, {}));
    expect(screen.queryByText('feedNewEntries')).not.toBeInTheDocument();
    await push({ feed: true });
    expect(screen.getByText('feedNewEntries')).toBeInTheDocument();
  });

  it('reads the open comments and the like count again when a push names the entry', async () => {
    fetchPublicFeed.mockResolvedValueOnce(page([entry(1), entry(5)]));
    fetchComments.mockResolvedValueOnce(comments(comment(1, 'First')));
    render(<FeedPage t={t} />, { wrapper: wrapper() });
    await screen.findByText('Entry 1');
    fireEvent.click(screen.getAllByRole('button', { name: 'commentsCount 1' })[0] as HTMLElement);
    expect(await screen.findByText('First')).toBeInTheDocument();

    // Another entry's push changes nothing here
    await push({ entries: new Set([5]) });
    expect(fetchComments).toHaveBeenCalledTimes(1);

    fetchComments.mockResolvedValueOnce(comments(comment(1, 'First'), comment(2, 'Second')));
    fetchPublicFeed.mockResolvedValueOnce(page([{ ...entry(1, 4), liked: true }]));
    await push({ entries: new Set([1]) });

    expect(await screen.findByText('Second')).toBeInTheDocument();
    expect(fetchPublicFeed).toHaveBeenLastCalledWith('community', 1, 1, { entry: 1 });
    expect(await screen.findByRole('button', { name: 'likeEntryBy Ada, likesCount 4', pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'commentsCount 2' })).toBeInTheDocument();

    // A read that fails keeps what shows; an entry gone from the feed keeps its count
    fetchComments.mockResolvedValueOnce({ data: null, error: 'commentsLoadError' });
    fetchPublicFeed.mockResolvedValue(page([]));
    await push({ resync: true });
    await waitFor(() => expect(fetchComments).toHaveBeenCalledTimes(3));
    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'likeEntryBy Ada, likesCount 4', pressed: true })).toBeInTheDocument();
  });
});
