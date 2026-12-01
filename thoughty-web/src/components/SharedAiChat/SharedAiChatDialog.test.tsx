import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SharedAiChat } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import { QuietModeContext } from '../QuietMode/quietMode';
import { RealtimeContext, type RealtimeChanges } from '../Realtime/realtime';
import SharedAiChatButton from './SharedAiChatButton';

const services = {
  fetchChat: vi.fn(),
  setLike: vi.fn(),
  addComment: vi.fn(),
  deleteComment: vi.fn(),
  report: vi.fn(),
};

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const maya = { id: 2, username: 'maya', avatarUrl: null };
const lena = { id: 1, username: 'lena', avatarUrl: null };

const chat = (overrides: Partial<SharedAiChat> = {}): SharedAiChat => ({
  entryId: 42,
  sharedAt: '2026-11-30T09:00:00.000Z',
  messages: [
    { role: 'user', content: 'Why do I walk at night?' },
    { role: 'assistant', content: 'Perhaps the quiet.' },
  ],
  author: maya,
  likeCount: 2,
  liked: false,
  comments: [{ id: 7, content: 'Same for me', createdAt: '2026-11-30T10:00:00.000Z', author: lena, canDelete: true }],
  commentTotal: 1,
  commentPolicy: 'everyone',
  canComment: true,
  ...overrides,
});

const changes = (changed: Partial<RealtimeChanges>): RealtimeChanges => ({
  resync: false, conversations: new Set(), activity: false, entries: new Set(), feed: false, diaries: new Set(), ...changed,
});

describe('A shared AI chat', () => {
  let listeners: Set<(changes: RealtimeChanges) => void>;
  const push = async (changed: Partial<RealtimeChanges>) => {
    await act(async () => {
      for (const listener of listeners) listener(changes(changed));
    });
  };

  function renderButton({ language = 'en', currentUserId = 1, quiet = false, initiallyOpen = false }: {
    language?: 'en' | 'fr'; currentUserId?: number; quiet?: boolean; initiallyOpen?: boolean;
  } = {}) {
    const subscribe = (listener: (changed: RealtimeChanges) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
      <QuietModeContext.Provider value={quiet}>
        <RealtimeContext value={{ connected: true, subscribe }}>{children}</RealtimeContext>
      </QuietModeContext.Provider>
    );
    return render(
      <SharedAiChatButton
        entryId={42}
        username="maya"
        currentUserId={currentUserId}
        theme="light"
        initiallyOpen={initiallyOpen}
        t={(key, params) => getTranslation(language, key, params)}
      />,
      { wrapper },
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
    listeners = new Set();
    services.fetchChat.mockResolvedValue({ data: chat(), error: null });
  });

  it('opens the read-only copy from the feed, with its likes and comments, and closes with Escape', async () => {
    const user = userEvent.setup();
    renderButton();

    const open = screen.getByRole('button', { name: 'AI chat shared by maya' });
    expect(open).toHaveTextContent('AI chat shared');
    await user.click(open);

    const dialog = await screen.findByRole('dialog', { name: 'AI chat shared by maya' });
    expect(await within(dialog).findByText('Why do I walk at night?')).toBeInTheDocument();
    expect(within(dialog).getByText('Perhaps the quiet.')).toHaveClass('privacy-text');
    expect(within(dialog).getByText(/conversation with the AI about this entry, shared on November 30, 2026/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Like the AI chat maya shared, Likes: 2' })).toHaveAttribute('aria-pressed', 'false');
    expect(within(dialog).getByRole('region', { name: 'Comments on this chat' })).toHaveTextContent('Same for me');
    expect(within(dialog).getByRole('button', { name: 'Close dialog' })).toHaveFocus();
    expect(services.fetchChat).toHaveBeenCalledWith(42);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(open).toHaveFocus();
  });

  it('likes, comments and deletes a comment once confirmed', async () => {
    const user = userEvent.setup();
    services.setLike.mockResolvedValue({ data: { liked: true, likeCount: 3 }, error: null });
    services.addComment.mockResolvedValue({
      data: { id: 8, content: 'Thank you', createdAt: '2026-11-30T11:00:00.000Z', author: lena, canDelete: true },
      error: null,
    });
    services.deleteComment.mockResolvedValue({ data: { id: 7, deleted: true }, error: null });
    renderButton({ initiallyOpen: true });
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Same for me');

    await user.click(within(dialog).getByRole('button', { name: /Like the AI chat maya shared/ }));
    expect(services.setLike).toHaveBeenCalledWith(42, true);
    expect(within(dialog).getByRole('button', { name: 'Like the AI chat maya shared, Likes: 3' })).toHaveAttribute('aria-pressed', 'true');

    await user.type(within(dialog).getByRole('textbox', { name: 'Write a comment' }), '  Thank you ');
    await user.click(within(dialog).getByRole('button', { name: 'Post' }));
    expect(services.addComment).toHaveBeenCalledWith(42, 'Thank you');
    expect(within(dialog).getByText('Thank you')).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: 'Write a comment' })).toHaveValue('');

    await user.click(within(dialog).getAllByRole('button', { name: 'Delete the comment by lena' })[0]!);
    const confirm = screen.getByRole('alertdialog');
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));
    expect(services.deleteComment).toHaveBeenCalledWith(42, 7);
    expect(within(dialog).queryByText('Same for me')).not.toBeInTheDocument();
  });

  it('says why a reader cannot comment, and why a comment was refused or could not be deleted', async () => {
    const user = userEvent.setup();
    services.fetchChat.mockResolvedValue({ data: chat({ canComment: false, commentPolicy: 'followers' }), error: null });
    const { unmount } = renderButton({ initiallyOpen: true });
    expect(await screen.findByText('Only followers of maya can comment.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    unmount();

    services.fetchChat.mockResolvedValue({ data: chat(), error: null });
    services.addComment.mockResolvedValue({ data: null, error: 'apiError_COMMENTS_CLOSED' });
    services.deleteComment.mockResolvedValue({ data: null, error: 'commentDeleteError' });
    renderButton({ initiallyOpen: true });
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Same for me');
    await user.type(within(dialog).getByRole('textbox', { name: 'Write a comment' }), 'Hi');
    await user.click(within(dialog).getByRole('button', { name: 'Post' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(getTranslation('en', 'apiError_COMMENTS_CLOSED'));
    expect(within(dialog).getByRole('textbox', { name: 'Write a comment' })).toHaveValue('Hi');

    await user.click(within(dialog).getByRole('button', { name: 'Delete the comment by lena' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(getTranslation('en', 'commentDeleteError'));
    expect(within(dialog).getByText('Same for me')).toBeInTheDocument();
  });

  it('reports another writer’s chat, never one’s own, and keeps the count out in quiet mode', async () => {
    const user = userEvent.setup();
    services.report.mockResolvedValue({ data: { entryId: 42, reason: 'spam', reportedAt: 'now' }, error: null });
    const { unmount } = renderButton({ initiallyOpen: true });
    const dialog = await screen.findByRole('dialog');
    await user.click(await within(dialog).findByRole('button', { name: 'Report this AI chat' }));
    const report = screen.getByRole('dialog', { name: 'Report the AI chat maya shared' });
    await user.click(within(report).getByRole('radio', { name: 'Spam' }));
    await user.click(within(report).getByRole('button', { name: 'Send report' }));
    expect(services.report).toHaveBeenCalledWith(42, { reason: 'spam', note: null }, 'aiChat');
    unmount();

    renderButton({ initiallyOpen: true, currentUserId: 2, quiet: true });
    const own = await screen.findByRole('dialog');
    await within(own).findByText('Same for me');
    expect(within(own).queryByRole('button', { name: 'Report this AI chat' })).not.toBeInTheDocument();
    expect(within(own).queryByText('2')).not.toBeInTheDocument();
  });

  it('reads the chat again on a push, and says it is gone once unshared or out of reach', async () => {
    renderButton({ initiallyOpen: true, language: 'fr' });
    const dialog = await screen.findByRole('dialog', { name: 'Discussion IA partagée par maya' });
    await within(dialog).findByText('Same for me');

    services.fetchChat.mockResolvedValueOnce({ data: chat({ commentTotal: 2, comments: [...chat().comments, { id: 9, content: 'Nouveau', createdAt: '2026-11-30T12:00:00.000Z', author: maya, canDelete: true }] }), error: null });
    await push({ entries: new Set([42]) });
    expect(await within(dialog).findByText('Nouveau')).toBeInTheDocument();

    // Another entry's change, or a read that fails for another reason, leaves the chat as it is
    await push({ entries: new Set([5]) });
    services.fetchChat.mockResolvedValueOnce({ data: null, error: 'aiChatSharedLoadError' });
    await push({ resync: true });
    expect(within(dialog).getByText('Nouveau')).toBeInTheDocument();
    expect(services.fetchChat).toHaveBeenCalledTimes(3);

    services.fetchChat.mockResolvedValueOnce({ data: null, error: 'apiError_AI_CHAT_NOT_SHARED' });
    await push({ entries: new Set([42]) });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Cette discussion IA n’est plus partagée.');
    expect(within(dialog).queryByText('Nouveau')).not.toBeInTheDocument();
  });

  it('says when the chat cannot be loaded at all', async () => {
    services.fetchChat.mockResolvedValue({ data: null, error: 'aiChatSharedLoadError' });
    renderButton({ initiallyOpen: true });

    expect(await screen.findByRole('alert')).toHaveTextContent('This AI chat could not be loaded.');
  });
});
