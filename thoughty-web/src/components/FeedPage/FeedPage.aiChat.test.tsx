import { render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import FeedPage from './FeedPage';

const fetchPublicFeed = vi.fn();
const fetchFollows = vi.fn();
const fetchComments = vi.fn();
const feedService = { fetchPublicFeed, fetchFollows, fetchComments };
const sharedAiChatService = { fetchChat: vi.fn() };

vi.mock('../../hooks/useFeedService', () => ({
  useFeedService: () => feedService,
}));

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => sharedAiChatService,
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, username: 'Me' } }),
}));

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);

const entry = (id: number, aiChatShared: boolean) => ({
  id,
  date: '2026-11-30',
  index: 1,
  title: null,
  timeOfDay: null,
  tags: [],
  content: `Entry ${id}`,
  format: 'plain' as const,
  createdAt: '2026-11-30T12:00:00.000Z',
  commentCount: 0,
  likeCount: 0,
  liked: false,
  saved: false,
  aiChatShared,
  visibility: 'public' as const,
  locked: false,
  author: { id: 2, username: 'maya', avatarUrl: null, isFollowed: true, followRequested: false, approvalRequired: false },
});

describe('FeedPage with shared AI chats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchFollows.mockResolvedValue({ data: { following: [], topics: [], followers: [], followerCount: 0 }, error: null });
    fetchComments.mockResolvedValue({ data: { comments: [], total: 0, commentPolicy: 'everyone', canComment: true, canModerate: false }, error: null });
    sharedAiChatService.fetchChat.mockResolvedValue({ data: null, error: 'aiChatSharedLoadError' });
  });

  it('offers the AI chat shared under an entry, and only there', async () => {
    fetchPublicFeed.mockResolvedValue({
      data: { entries: [entry(1, true), entry(2, false)], total: 2, page: 1, totalPages: 1, hasMore: false },
      error: null,
    });
    render(<FeedPage t={t} />);

    const [withChat, without] = (await screen.findAllByRole('article')) as [HTMLElement, HTMLElement];
    expect(within(withChat).getByRole('button', { name: 'AI chat shared by maya' })).toHaveAttribute('aria-haspopup', 'dialog');
    expect(within(without).queryByRole('button', { name: /AI chat shared/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the chat at once when a notification about it leads to the entry', async () => {
    fetchPublicFeed.mockResolvedValue({
      data: { entries: [entry(1, true)], total: 1, page: 1, totalPages: 1, hasMore: false },
      error: null,
    });
    render(<FeedPage t={t} filters={{ entry: 1, aiChat: true }} />);

    expect(await screen.findByRole('dialog', { name: 'AI chat shared by maya' })).toBeInTheDocument();
    // The chat is fetched from an effect, which React may run just after the dialog's DOM appears.
    await waitFor(() => expect(sharedAiChatService.fetchChat).toHaveBeenCalledWith(1));
  });
});
