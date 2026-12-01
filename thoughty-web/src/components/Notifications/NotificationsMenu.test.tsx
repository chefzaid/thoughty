import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import type { AppNotification } from '../../services/api';
import { withFeatureFlags } from '../../test/featureFlags';
import { QuietModeContext } from '../QuietMode/quietMode';
import { getTranslation } from '../../utils/translations';
import NotificationsMenu from './NotificationsMenu';
import { notificationIcon, notificationMessage } from './notificationMessage';

const service = { list: vi.fn(), countUnread: vi.fn(), markRead: vi.fn() };

// Answering an invite is DiaryInviteAnswer's own (SharedDiaries.test.tsx)
vi.mock('../SharedDiaries/DiaryInviteAnswer', () => ({
  default: ({ diaryId }: { diaryId: number }) => <span>{`answer invite ${diaryId}`}</span>,
}));

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => service,
}));

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);

const actor = { id: 2, username: 'maya', avatarUrl: null };
const commentNotification: AppNotification = {
  id: 'comment:7',
  type: 'comment',
  createdAt: '2026-11-21T08:30:00.000Z',
  unread: true,
  actor,
  entry: { id: 42, date: '2026-11-20', index: 1, title: 'Morning walk' },
  comment: { id: 7, excerpt: 'What a lovely morning' },
  conversation: null,
  moderation: null, aiAccess: null, diary: null,
};
const messageNotification: AppNotification = {
  id: 'message:9',
  type: 'message',
  createdAt: '2026-11-21T09:00:00.000Z',
  unread: true,
  actor: { id: 4, username: 'noa', avatarUrl: null },
  entry: null,
  comment: null,
  conversation: { id: 9, messageCount: 3, excerpt: 'See you on Sunday', group: null },
  moderation: null, aiAccess: null, diary: null,
};
const moderationNotification: AppNotification = {
  id: 'moderation:5',
  type: 'moderation',
  createdAt: '2026-11-22T09:00:00.000Z',
  unread: true,
  actor: null,
  entry: { id: 42, date: '2026-11-20', index: 1, title: null },
  comment: null,
  conversation: null,
  moderation: { action: 'request_private', reason: 'violence', deadline: '2026-12-02T12:00:00.000Z', until: null }, aiAccess: null, diary: null,
};
const notifications: AppNotification[] = [
  commentNotification,
  {
    id: 'follow:3',
    type: 'follow',
    createdAt: '2026-11-20T08:30:00.000Z',
    unread: false,
    actor: { id: 3, username: 'sam', avatarUrl: null },
    entry: null,
    comment: null,
    conversation: null,
    moderation: null, aiAccess: null, diary: null,
  },
];

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
}

function renderMenu({ quiet = false, publicSharing = true, language = 'en' } = {}) {
  const Flags = withFeatureFlags({ publicSharing });
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <MemoryRouter initialEntries={['/journal']}>
      <Flags>
        <QuietModeContext.Provider value={quiet}>{children}</QuietModeContext.Provider>
      </Flags>
    </MemoryRouter>
  );
  return render(
    <Routes>
      <Route
        path="*"
        element={(
          <>
            <NotificationsMenu language={language} t={language === 'fr' ? fr : en} />
            <LocationProbe />
          </>
        )}
      />
    </Routes>,
    { wrapper },
  );
}

describe('NotificationsMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    service.countUnread.mockResolvedValue({ data: { unreadCount: 3 }, error: null });
    service.list.mockResolvedValue({ data: { notifications, unreadCount: 3 }, error: null });
    service.markRead.mockResolvedValue({ data: { unreadCount: 0 }, error: null });
  });

  it('shows how many are new, lists them when opened and marks them read', async () => {
    renderMenu();

    const bell = await screen.findByRole('button', { name: 'Notifications, 3 new' });
    expect(bell).toHaveTextContent('3');
    fireEvent.click(bell);

    const panel = await screen.findByRole('region', { name: 'Notifications' });
    expect(await within(panel).findByRole('button', { name: /maya commented on “Morning walk”/ })).toHaveTextContent(
      'What a lovely morning',
    );
    expect(within(panel).getByText('sam started following you')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /sam/ })).not.toBeInTheDocument();
    expect(within(panel).getAllByText(/New/)).toHaveLength(1);
    await waitFor(() => expect(service.markRead).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('button', { name: 'Notifications', expanded: true })).not.toHaveTextContent('3');
  });

  it('opens the entry a notification is about in the feed, and closes', async () => {
    renderMenu();
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications, 3 new' }));

    fireEvent.click(await screen.findByRole('button', { name: /maya commented/ }));

    expect(screen.getByTestId('location')).toHaveTextContent('/feed?entry=42');
    expect(screen.getByRole('region', { hidden: true })).not.toBeVisible();
  });

  it('opens the AI chat shared under the entry for a like or a comment on it', async () => {
    const chatComment: AppNotification = {
      ...commentNotification, id: 'aiChatComment:12', type: 'aiChatComment', comment: { id: 12, excerpt: 'Good question' },
    };
    const chatLike: AppNotification = {
      ...commentNotification, id: 'aiChatLike:43:3', type: 'aiChatLike', comment: null,
      actor: { id: 3, username: 'sam', avatarUrl: null }, entry: { id: 43, date: '2026-11-20', index: 2, title: null },
    };
    service.list.mockResolvedValue({ data: { notifications: [chatComment, chatLike], unreadCount: 2 }, error: null });
    renderMenu();
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications, 3 new' }));

    expect(await screen.findByRole('button', { name: /maya commented on the AI chat you shared under “Morning walk”/ })).toBeInTheDocument();
    expect(notificationMessage(chatLike, 'en', en)).toBe('sam liked the AI chat you shared under your entry of November 20, 2026');
    expect(notificationMessage(chatLike, 'fr', fr)).toMatch(/^sam a aimé la discussion IA que vous avez partagée sous/);
    expect(notificationIcon(chatLike)).toBe('heart');
    expect(notificationIcon(chatComment)).toBe('comment');
    fireEvent.click(screen.getByRole('button', { name: /sam liked the AI chat/ }));
    expect(screen.getByTestId('location')).toHaveTextContent('/feed?entry=43&aiChat=1');
  });

  it('tells the writer an admin removed the AI chat they shared', () => {
    const removed = { ...moderationNotification, moderation: { action: 'remove_ai_chat' as const, reason: 'spam' as const, deadline: null, until: null } };
    expect(notificationMessage(removed, 'en', en)).toBe(
      'An admin removed the AI chat you shared under your entry, with its likes and comments. Reason: Spam.',
    );
  });

  it('closes on Escape, giving the focus back to the bell, and when the focus leaves', async () => {
    renderMenu();
    const bell = await screen.findByRole('button', { name: 'Notifications, 3 new' });
    fireEvent.click(bell);
    await screen.findByRole('button', { name: /maya commented/ });

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(bell).toHaveAttribute('aria-expanded', 'false');
    expect(bell).toHaveFocus();

    fireEvent.click(bell);
    fireEvent.blur(bell, { relatedTarget: document.body });
    expect(bell).toHaveAttribute('aria-expanded', 'false');
  });

  it('tells of the unread messages of a conversation once, and opens that conversation', async () => {
    service.list.mockResolvedValue({ data: { notifications: [messageNotification, ...notifications], unreadCount: 3 }, error: null });
    renderMenu();
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications, 3 new' }));

    const item = await screen.findByRole('button', { name: /noa sent you 3 messages/ });
    expect(within(item).getByText('See you on Sunday')).toHaveClass('privacy-text');
    fireEvent.click(item);

    expect(screen.getByTestId('location')).toHaveTextContent('/messages?conversation=9');
  });

  it('tells the writer of a moderation decision from no one, and offers to appeal it on the Contact page', async () => {
    service.list.mockResolvedValue({ data: { notifications: [moderationNotification], unreadCount: 1 }, error: null });
    renderMenu();
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications, 3 new' }));

    const panel = await screen.findByRole('region', { name: 'Notifications' });
    expect(await within(panel).findByText(/An admin asks you to make your entry private by December 2, 2026/)).toHaveTextContent(
      'Reason: Violence or threats.',
    );
    // Its entry may be out of the feed, so the notice leads nowhere but to the appeal
    expect(within(panel).queryByRole('button', { name: /An admin/ })).not.toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Appeal this decision' })).toHaveAttribute('href', '/contact?topic=appeal');
  });

  it('tells the writer their sharing is restored, with nothing to appeal', async () => {
    const lifted = { ...moderationNotification, id: 'moderation:6', entry: null, moderation: { action: 'lift' as const, reason: null, deadline: null, until: null } };
    service.list.mockResolvedValue({ data: { notifications: [lifted], unreadCount: 1 }, error: null });
    renderMenu();
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications, 3 new' }));

    const panel = await screen.findByRole('region', { name: 'Notifications' });
    expect(await within(panel).findByText('Your public sharing is restored. Entries hidden by moderation stay hidden.')).toBeInTheDocument();
    expect(within(panel).queryByRole('link', { name: 'Appeal this decision' })).not.toBeInTheDocument();
    expect(notificationMessage(lifted, 'fr', fr)).toBe('Vos partages publics sont rétablis. Les entrées masquées par la modération le restent.');
  });

  it('tells the writer an admin turned AI off for them, with what it means, and back on, never by whom', async () => {
    const aiNotice = (enabled: boolean) => ({
      ...moderationNotification, id: `aiAccess:${enabled ? 2 : 1}`, type: 'aiAccess' as const, entry: null, moderation: null,
      aiAccess: { enabled },
    });
    service.list.mockResolvedValue({ data: { notifications: [aiNotice(true), aiNotice(false)], unreadCount: 2 }, error: null });
    renderMenu();
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications, 3 new' }));

    const panel = await screen.findByRole('region', { name: 'Notifications' });
    expect(await within(panel).findByText('AI features are back on for your account.')).toBeInTheDocument();
    expect(within(panel).getByText('An admin turned AI features off for your account. Everything else works as usual.')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /AI features/ })).not.toBeInTheDocument();
    expect(within(panel).getAllByRole('link', { name: 'What this means' })).toHaveLength(1);
    expect(within(panel).getByRole('link', { name: 'What this means' })).toHaveAttribute('href', '/help/troubleshooting/ai-not-available');
    expect(notificationMessage(aiNotice(false), 'fr', fr)).toBe('Un administrateur a désactivé les fonctions d’IA pour votre compte. Tout le reste fonctionne comme d’habitude.');
    expect(notificationMessage({ ...aiNotice(true), aiAccess: null }, 'en', en)).toBe('An admin turned AI features off for your account. Everything else works as usual.');
    expect(notificationIcon(aiNotice(true))).toBe('sparkle');
  });

  it('leaves out how many messages came in quiet mode', async () => {
    service.list.mockResolvedValue({ data: { notifications: [messageNotification], unreadCount: 1 }, error: null });
    renderMenu({ quiet: true });
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications, some new' }));

    expect(await screen.findByRole('button', { name: /noa wrote to you/ })).not.toHaveTextContent(/3/);
  });

  it('says only that something is new in quiet mode', async () => {
    renderMenu({ quiet: true });

    const bell = await screen.findByRole('button', { name: 'Notifications, some new' });
    expect(bell).not.toHaveTextContent(/\d/);
  });

  it('caps the count it shows', async () => {
    service.countUnread.mockResolvedValue({ data: { unreadCount: 120 }, error: null });
    renderMenu();

    expect(await screen.findByRole('button', { name: 'Notifications, 120 new' })).toHaveTextContent('99+');
  });

  it('says when there is nothing yet, and offers to try again when the list cannot load', async () => {
    service.countUnread.mockResolvedValue({ data: { unreadCount: 0 }, error: null });
    service.list.mockResolvedValueOnce({ data: { notifications: [], unreadCount: 0 }, error: null });
    renderMenu();
    const bell = await screen.findByRole('button', { name: 'Notifications' });
    fireEvent.click(bell);
    expect(await screen.findByText(/Nothing yet/)).toBeInTheDocument();
    fireEvent.click(bell);

    service.list.mockResolvedValueOnce({ data: null, error: 'notificationsLoadError' });
    fireEvent.click(bell);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Your notifications could not be loaded.');
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: /maya commented/ })).toBeInTheDocument();
  });

  it('is not there while public sharing is off', () => {
    renderMenu({ publicSharing: false });

    expect(screen.queryByRole('button', { name: /Notifications/ })).not.toBeInTheDocument();
    expect(service.countUnread).not.toHaveBeenCalled();
  });

  it('is in French too', async () => {
    renderMenu({ language: 'fr' });

    expect(await screen.findByRole('button', { name: 'Notifications, 3 nouvelles' })).toBeInTheDocument();
  });
});

describe('notificationMessage', () => {
  const base = commentNotification;

  it('names an entry by its title, or else by its day, yours or the one you commented on', () => {
    const untitled = { id: 42, date: '2026-11-20', index: 1, title: null };
    expect(notificationMessage({ ...base, type: 'entryLike', entry: untitled, comment: null }, 'en', en)).toBe(
      'maya liked your entry of November 20, 2026',
    );
    expect(notificationMessage({ ...base, type: 'commentLike', entry: untitled }, 'en', en)).toBe(
      'maya liked your comment on the entry of November 20, 2026',
    );
    expect(notificationMessage({ ...base, type: 'commentLike', entry: untitled }, 'fr', fr)).toBe(
      'maya a aimé votre commentaire sur l’entrée du 20 novembre 2026',
    );
    expect(notificationMessage(base, 'fr', fr)).toBe('maya a commenté « Morning walk »');
  });

  it('tells of an invite to write in another writer’s diary, with the diary’s icon, in each language', () => {
    const invite = { ...base, type: 'diaryInvite' as const, entry: null, comment: null, diary: { id: 12, name: 'Our family', icon: '🏡' } };
    expect(notificationMessage(invite, 'en', en)).toBe('maya invited you to write in 🏡 Our family');
    expect(notificationMessage(invite, 'fr', fr)).toBe('maya vous a invité à écrire dans 🏡 Our family');
    expect(notificationMessage({ ...invite, diary: null }, 'en', en)).toBe('maya invited you to write in ');
    expect(notificationIcon(invite)).toBe('book');
  });

  it('offers to accept or decline an invite to a shared diary in the list', async () => {
    const invite = { ...notifications[0]!, id: 'diaryInvite:12', type: 'diaryInvite' as const, entry: null, comment: null, diary: { id: 12, name: 'Our family', icon: '🏡' } };
    service.list.mockResolvedValue({ data: { notifications: [invite], unreadCount: 1 }, error: null });
    renderMenu();

    fireEvent.click(await screen.findByRole('button', { name: /Notifications/ }));
    expect(await screen.findByText('maya invited you to write in 🏡 Our family')).toBeInTheDocument();
    expect(screen.getByText('answer invite 12')).toBeInTheDocument();
  });

  it('tells of a request to follow, and where to answer it', () => {
    const request = { ...base, id: 'followRequest:2', type: 'followRequest' as const, entry: null, comment: null };
    expect(notificationMessage(request, 'en', en)).toBe(
      'maya asks to follow you. Approve or decline in the feed’s Following tab',
    );
    expect(notificationMessage(request, 'fr', fr)).toBe(
      'maya demande à vous suivre. Approuvez ou refusez dans l’onglet Abonnements du fil',
    );
    expect(notificationIcon(request)).toBe('person-add');
  });

  it('tells each moderation decision with its reason and dates, in each language', () => {
    const decided = (moderation: AppNotification['moderation'], title: string | null = null) =>
      ({ ...moderationNotification, entry: { id: 42, date: '2026-11-20', index: 1, title }, moderation });
    expect(notificationMessage(decided({ action: 'hide_entry', reason: 'hate', deadline: null, until: null }, 'Walk'), 'en', en)).toBe(
      'An admin hid “Walk” from the feed. Reason: Hate.',
    );
    expect(notificationMessage(decided({ action: 'auto_hide', reason: 'spam', deadline: null, until: null }), 'fr', fr)).toBe(
      'La date limite est passée alors que votre entrée était encore partagée : elle est désormais masquée du fil. Raison : Spam.',
    );
    expect(notificationMessage(decided({ action: 'suspend', reason: 'harassment', deadline: null, until: '2026-12-29T12:00:00.000Z' }), 'en', en)).toMatch(
      /^An admin suspended your sharing until December 29, 2026.*Your private journal is not affected\. Reason: Harassment\.$/,
    );
    expect(notificationMessage(decided({ action: 'ban', reason: null, deadline: null, until: null }), 'fr', fr)).toBe(
      'Un administrateur a mis fin à vos partages définitivement. Votre journal privé n’est pas concerné.',
    );
    expect(notificationMessage({ ...moderationNotification, moderation: null }, 'en', en)).toBe('');
    expect(notificationIcon(moderationNotification)).toBe('shield');
  });

  it('counts the unread messages of a conversation in each language', () => {
    const one = { ...messageNotification, conversation: { id: 9, messageCount: 1, excerpt: 'Hi', group: null } };
    expect(notificationMessage(one, 'en', en)).toBe('noa sent you a message');
    expect(notificationMessage(messageNotification, 'fr', fr)).toBe('noa vous a envoyé 3 messages');
    expect(notificationMessage(one, 'fr', fr, true)).toBe('noa vous a écrit');
    expect(notificationMessage({ ...messageNotification, conversation: null }, 'en', en)).toBe('noa sent you a message');
    expect(notificationIcon(messageNotification)).toBe('mail');
  });

  it('names the group of the messages by its name, or else its members, in each language', () => {
    const inGroup = (messageCount: number, group: { name: string | null; memberNames: string[] }) =>
      ({ ...messageNotification, conversation: { id: 12, messageCount, excerpt: 'Hi', group } });
    expect(notificationMessage(inGroup(1, { name: 'Walkers', memberNames: ['lena', 'noa'] }), 'en', en)).toBe('noa wrote in Walkers');
    expect(notificationMessage(inGroup(3, { name: null, memberNames: ['lena', 'noa'] }), 'en', en)).toBe(
      '3 new messages in lena and noa, the newest from noa',
    );
    expect(notificationMessage(inGroup(2, { name: null, memberNames: ['lena', 'noa', 'sam'] }), 'fr', fr)).toBe(
      '2 nouveaux messages dans lena, noa et sam, le dernier de noa',
    );
    expect(notificationMessage(inGroup(2, { name: 'Walkers', memberNames: [] }), 'en', en, true)).toBe('New messages in Walkers');
    expect(notificationMessage(inGroup(1, { name: null, memberNames: [] }), 'fr', fr, true)).toBe('Nouveaux messages dans un groupe');
  });
});
