import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChatMessage, Conversation, ConversationGroup } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation } from '../../utils/translations';
import { conversationTitle } from './conversationTitle';
import MessagesPage from './MessagesPage';

const services = {
  list: vi.fn(),
  countUnread: vi.fn(),
  open: vi.fn(),
  thread: vi.fn(),
  send: vi.fn(),
  markRead: vi.fn(),
  deleteMessage: vi.fn(),
  deleteConversation: vi.fn(),
  fetchFollows: vi.fn(),
  createGroup: vi.fn(),
  renameGroup: vi.fn(),
  addGroupMember: vi.fn(),
  leaveGroup: vi.fn(),
};

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);
const person = (id: number, username: string) => ({ id, username, avatarUrl: null });
const followed = (id: number, username: string) => ({ ...person(id, username), followedAt: '2026-11-01T08:00:00.000Z' });
const message = (id: number, body: string, sender = person(2, 'maya')): ChatMessage => ({
  id,
  conversationId: 12,
  senderId: sender.id,
  sender,
  mine: sender.id === 1,
  body,
  createdAt: '2026-11-28T08:30:00.000Z',
  entry: null,
  entryUnavailable: false,
});
const groupOf = (overrides: Partial<ConversationGroup> = {}): ConversationGroup => ({
  name: 'Walkers',
  creatorId: 1,
  isCreator: true,
  canAddMembers: true,
  members: [person(4, 'lena'), person(2, 'maya')],
  ...overrides,
});
const group = (overrides: Partial<ConversationGroup> = {}, conversation: Partial<Conversation> = {}): Conversation => ({
  id: 12,
  writer: null,
  group: groupOf(overrides),
  lastMessage: message(30, 'Sunday?'),
  unreadCount: 0,
  canWrite: true,
  request: null,
  ...conversation,
});

function renderPage(conversationId: number | null = null) {
  const onOpenConversation = vi.fn();
  render(
    <MemoryRouter>
      <QueryClientProvider client={createTestQueryClient()}>
        <MessagesPage language="en" conversationId={conversationId} onOpenConversation={onOpenConversation} t={en} />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return { onOpenConversation };
}

const showThread = (conversation: Conversation, messages: ChatMessage[] = [message(29, 'Hi all', person(1, 'reader')), message(30, 'Sunday?')]) =>
  services.thread.mockResolvedValue({ data: { conversation, messages, hasMore: false }, error: null });

describe('group conversations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.list.mockResolvedValue({ data: { conversations: [group()] }, error: null });
    services.fetchFollows.mockResolvedValue({
      data: {
        following: [followed(2, 'maya'), followed(4, 'lena'), followed(5, 'noa')],
        followers: [followed(2, 'maya'), followed(4, 'lena'), followed(5, 'noa')],
      },
      error: null,
    });
    services.markRead.mockResolvedValue({ data: { unreadCount: 0 }, error: null });
    showThread(group());
  });

  it('names a group by its name, or else its members, and shows who wrote its newest message', async () => {
    services.list.mockResolvedValue({
      data: { conversations: [group(), group({ name: null }, { id: 13, lastMessage: message(31, 'Tea?', person(4, 'lena')) })] },
      error: null,
    });
    renderPage();

    const list = await screen.findByRole('region', { name: 'Conversations' });
    expect(await within(list).findByRole('button', { name: /Walkers/ })).toHaveTextContent('maya: Sunday?');
    expect(within(list).getByRole('button', { name: /lena and maya/ })).toHaveTextContent('lena: Tea?');
    expect(conversationTitle(group({ members: [] }, { group: { ...groupOf(), name: null, members: [] } }), 'fr', fr)).toBe('Personne d’autre que vous');
  });

  it('shows its members, the creator marked, each message by its writer, and renames it for its creator', async () => {
    services.renameGroup.mockResolvedValue({ data: group({ name: 'Sunday walkers' }), error: null });
    renderPage(12);

    const thread = await screen.findByRole('region', { name: 'Group Walkers' });
    const members = within(thread).getByRole('region', { name: 'Members' });
    expect(within(members).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Youmade the group', 'Llena', 'Mmaya']);
    const bubbles = within(within(thread).getByRole('log')).getAllByRole('listitem');
    expect(bubbles[1]).toHaveTextContent('maya');
    expect(bubbles[0]).not.toHaveTextContent('reader');
    expect(within(thread).getByLabelText('Message to Walkers')).toBeInTheDocument();

    fireEvent.click(within(members).getByRole('button', { name: 'Rename' }));
    fireEvent.change(within(members).getByLabelText('Group name'), { target: { value: '  Sunday walkers ' } });
    fireEvent.click(within(members).getByRole('button', { name: 'Save the name' }));

    await waitFor(() => expect(services.renameGroup).toHaveBeenCalledWith(12, 'Sunday walkers'));
    await waitFor(() => expect(within(members).queryByLabelText('Group name')).not.toBeInTheDocument());
  });

  it('adds a writer who follows the creator back and is not in the group yet, and says why one could not be', async () => {
    services.addGroupMember.mockResolvedValueOnce({ data: null, error: 'apiError_GROUP_FULL' });
    renderPage(12);

    const members = await screen.findByRole('region', { name: 'Members' });
    const select = await within(members).findByLabelText('Writer to add');
    expect(within(select).getAllByRole('option').map((option) => option.textContent)).toEqual(['Add a member', 'noa']);
    fireEvent.change(select, { target: { value: '5' } });
    fireEvent.click(within(members).getByRole('button', { name: 'Add' }));

    expect(await within(members).findByRole('alert')).toHaveTextContent('a group holds 20 at most');
    expect(services.addGroupMember).toHaveBeenCalledWith(12, 5);
  });

  it('says when the group is full', async () => {
    showThread(group({ canAddMembers: false }));
    renderPage(12);

    expect(await screen.findByText('This group has 20 writers, as many as it can hold.')).toBeInTheDocument();
  });

  it('says when everyone who follows the creator back is already in it', async () => {
    showThread(group({ members: [person(4, 'lena'), person(2, 'maya'), person(5, 'noa')] }));
    renderPage(12);

    expect(await screen.findByText(/already in this group/)).toBeInTheDocument();
  });

  it('lets a member who did not make it only leave it, once confirmed, and goes back to the list', async () => {
    showThread(group({ creatorId: null, isCreator: false, canAddMembers: false }));
    services.leaveGroup.mockResolvedValue({ data: { unreadCount: 0 }, error: null });
    const { onOpenConversation } = renderPage(12);

    const members = await screen.findByRole('region', { name: 'Members' });
    expect(within(members).getByText(/has left it, so no one can add members/)).toBeInTheDocument();
    expect(within(members).queryByRole('button', { name: 'Rename' })).not.toBeInTheDocument();
    expect(within(members).queryByLabelText('Writer to add')).not.toBeInTheDocument();
    fireEvent.click(within(members).getByRole('button', { name: 'Leave group' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('The messages you wrote stay with the other members, under your name.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Leave group' }));

    await waitFor(() => expect(onOpenConversation).toHaveBeenCalledWith(null));
    expect(services.leaveGroup).toHaveBeenCalledWith(12);
  });

  it('asks the creator to confirm leaving, and says why leaving failed', async () => {
    services.leaveGroup.mockResolvedValue({ data: null, error: 'groupLeaveError' });
    const { onOpenConversation } = renderPage(12);

    fireEvent.click(await screen.findByRole('button', { name: 'Leave group' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('once you leave, no one can add members or rename it');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Leave group' }));

    expect(await screen.findByText('You could not leave this group. Try again.')).toBeInTheDocument();
    expect(onOpenConversation).not.toHaveBeenCalled();
  });

  it('confirms deleting a group or one of its messages for the reader alone', async () => {
    renderPage(12);

    fireEvent.click(await screen.findByRole('button', { name: 'Delete conversation' }));
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('the other members still have them');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }));
    const [firstDelete] = screen.getAllByRole('button', { name: 'Delete this message for you' });
    if (firstDelete) fireEvent.click(firstDelete);
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('the other members still have it');
  });

  it('says a group without messages for the reader shows the newer ones', async () => {
    showThread(group({ isCreator: false }), []);
    renderPage(12);

    expect(await screen.findByText(/The messages sent from now on show here/)).toBeInTheDocument();
  });

  it('makes a group of at least two writers with its first message, and opens it', async () => {
    services.createGroup.mockResolvedValue({ data: group({}, { id: 14 }), error: null });
    const { onOpenConversation } = renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'New group' }));
    const form = screen.getByRole('form', { name: 'New group' });
    fireEvent.click(within(form).getByRole('checkbox', { name: 'maya' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Create the group' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Choose at least 2 writers.');
    fireEvent.click(within(form).getByRole('checkbox', { name: 'noa' }));
    fireEvent.click(within(form).getByRole('checkbox', { name: 'maya' }));
    fireEvent.click(within(form).getByRole('checkbox', { name: 'maya' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Create the group' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Write the first message.');
    fireEvent.change(within(form).getByLabelText('First message'), { target: { value: ' Hello both ' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Create the group' }));

    await waitFor(() => expect(onOpenConversation).toHaveBeenCalledWith(14));
    expect(services.createGroup).toHaveBeenCalledWith({ memberIds: [5, 2], body: 'Hello both' });
    expect(screen.queryByRole('form', { name: 'New group' })).not.toBeInTheDocument();
  });

  it('sends the name given, says why a group was not made, and can be put away', async () => {
    services.createGroup.mockResolvedValue({ data: null, error: 'apiError_USER_NOT_FOUND' });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'New group' }));
    const form = screen.getByRole('form', { name: 'New group' });
    fireEvent.click(within(form).getByRole('checkbox', { name: 'maya' }));
    fireEvent.click(within(form).getByRole('checkbox', { name: 'lena' }));
    fireEvent.change(within(form).getByLabelText('Name (optional)'), { target: { value: ' Walkers ' } });
    fireEvent.change(within(form).getByLabelText('First message'), { target: { value: 'Hi' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Create the group' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent('could not be found');
    expect(services.createGroup).toHaveBeenCalledWith({ memberIds: [2, 4], body: 'Hi', name: 'Walkers' });
    fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'New group' })).toBeInTheDocument();
  });
});
