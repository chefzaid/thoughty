import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChatMessage, Conversation } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation } from '../../utils/translations';
import MessagesPage from './MessagesPage';

const services = {
  list: vi.fn(),
  countUnread: vi.fn(),
  thread: vi.fn(),
  markRead: vi.fn(),
  fetchFollows: vi.fn(),
  requests: vi.fn(),
  acceptRequest: vi.fn(),
  declineRequest: vi.fn(),
  setWriterBlocked: vi.fn(),
};

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const message = (id: number, body: string, mine = false): ChatMessage => ({
  id,
  conversationId: 7,
  senderId: mine ? 1 : 2,
  sender: mine ? { id: 1, username: 'reader', avatarUrl: null } : { id: 2, username: 'maya', avatarUrl: null },
  mine,
  body,
  createdAt: '2026-11-28T08:30:00.000Z',
  entry: null,
  entryUnavailable: false,
});
const conversation = (overrides: Partial<Conversation> = {}): Conversation => ({
  id: 7,
  writer: { id: 2, username: 'maya', avatarUrl: null },
  group: null,
  request: { sentByMe: false },
  lastMessage: message(30, 'Your river walk moved me'),
  unreadCount: 0,
  canWrite: false,
  ...overrides,
});
const threadOf = (summary: Conversation) => ({
  data: { conversation: summary, messages: summary.lastMessage ? [summary.lastMessage] : [], hasMore: false },
  error: null,
});

function renderPage(conversationId: number | null = null, language: 'en' | 'fr' = 'en') {
  const onOpenConversation = vi.fn();
  render(
    <MemoryRouter>
      <QueryClientProvider client={createTestQueryClient()}>
        <MessagesPage
          language={language}
          conversationId={conversationId}
          onOpenConversation={onOpenConversation}
          t={(key, params) => getTranslation(language, key, params)}
        />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return { onOpenConversation };
}

describe('Message requests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.list.mockResolvedValue({ data: { conversations: [] }, error: null });
    services.fetchFollows.mockResolvedValue({ data: { following: [], followers: [] }, error: null });
    services.requests.mockResolvedValue({ data: { conversations: [conversation()] }, error: null });
    services.thread.mockResolvedValue(threadOf(conversation()));
    services.markRead.mockResolvedValue({ data: { unreadCount: 0 }, error: null });
  });

  it('keeps requests in their own tab, with how many wait, and opens one from there', async () => {
    const { onOpenConversation } = renderPage();

    const requestsTab = await screen.findByRole('tab', { name: 'Requests (1)' });
    const conversationsTab = screen.getByRole('tab', { name: 'Conversations' });
    expect(conversationsTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('No conversations yet.');

    fireEvent.click(requestsTab);
    expect(requestsTab).toHaveAttribute('aria-selected', 'true');
    const list = within(screen.getByRole('tabpanel')).getByRole('list', { name: 'Message requests' });
    fireEvent.click(within(list).getByRole('button', { name: /maya/ }));
    expect(onOpenConversation).toHaveBeenCalledWith(7);

    // The arrow keys move between the tabs
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(conversationsTab).toHaveFocus();
    expect(conversationsTab).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'Enter' });
    expect(conversationsTab).toHaveAttribute('aria-selected', 'true');
  });

  it('shows no tabs while no request waits', async () => {
    services.requests.mockResolvedValue({ data: { conversations: [] }, error: null });
    renderPage();
    expect(await screen.findByText('No conversations yet.')).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('empties the Requests tab in French once the last one is declined, without a composer meanwhile', async () => {
    services.declineRequest.mockResolvedValue({ data: { conversations: [] }, error: null });
    const { onOpenConversation } = renderPage(7, 'fr');

    fireEvent.click(await screen.findByRole('tab', { name: 'Demandes (1)' }));
    expect(await screen.findByRole('note')).toHaveTextContent('maya ne vous suit pas en retour');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Supprimer la conversation/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Refuser' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Refuser cette demande ?' });
    expect(dialog).toHaveTextContent('maya n’est pas averti');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Refuser' }));

    await waitFor(() => expect(onOpenConversation).toHaveBeenCalledWith(null));
    expect(services.declineRequest).toHaveBeenCalledWith(7);
    expect(await screen.findByText(/Aucune demande de message/)).toBeInTheDocument();
  });

  it('accepts a request, which then takes answers', async () => {
    services.acceptRequest.mockResolvedValue({ data: conversation({ request: null, canWrite: true }), error: null });
    renderPage(7);

    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }));
    services.thread.mockResolvedValue(threadOf(conversation({ request: null, canWrite: true })));

    expect(await screen.findByRole('textbox', { name: 'Message to maya' })).toBeInTheDocument();
    expect(services.acceptRequest).toHaveBeenCalledWith(7);
  });

  it('declines and then blocks the writer, once confirmed, and says when an answer fails', async () => {
    services.acceptRequest.mockResolvedValue({ data: null, error: 'apiError_MESSAGE_REQUEST_NOT_FOUND' });
    services.declineRequest.mockResolvedValue({ data: { conversations: [] }, error: null });
    services.setWriterBlocked.mockResolvedValueOnce({ data: null, error: '' });
    renderPage(7);

    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This message request is no longer waiting for you.');

    fireEvent.click(screen.getByRole('button', { name: 'Block maya' }));
    fireEvent.click(within(screen.getByRole('alertdialog', { name: 'Block maya?' })).getByRole('button', { name: 'Block maya' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This writer could not be blocked.');
    expect(services.declineRequest).toHaveBeenCalledWith(7);
    expect(services.setWriterBlocked).toHaveBeenCalledWith(2, true);

    services.declineRequest.mockResolvedValueOnce({ data: null, error: 'messageRequestActionError' });
    fireEvent.click(screen.getByRole('button', { name: 'Block maya' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Block maya' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This request could not be answered.');
  });

  it('tells the sender their request waits, with no composer', async () => {
    services.requests.mockResolvedValue({ data: { conversations: [] }, error: null });
    services.thread.mockResolvedValue(threadOf(conversation({ request: { sentByMe: true }, lastMessage: message(30, 'Hello', true) })));
    renderPage(7);

    expect(await screen.findByRole('note')).toHaveTextContent('Your message request is waiting for maya to accept it.');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete conversation' })).toBeInTheDocument();
  });
});
