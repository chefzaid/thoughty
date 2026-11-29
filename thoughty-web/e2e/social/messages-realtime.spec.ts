import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import type { MockConversation } from '../support/mockApp.routes.messages';
import type { MockEntry } from '../support/mockApp.shared';
import { navGroupButton } from '../support/navigation';

/**
 * Pushes on the real-time socket (`page.routeWebSocket`, `support/mockRealtime.ts`): with the socket open the app
 * polls only every five minutes, so what shows here within a few seconds came from the push. The push only names
 * the conversation; the app reads the rest from the mock API, as from the real one.
 */
const PUSHED_WITHIN_MS = 5_000;

const publicEntry = (id: number, userId: number, authorUsername: string): MockEntry => ({
  id,
  userId,
  authorUsername,
  date: `2026-07-${String(10 + id).padStart(2, '0')}`,
  index: 1,
  content: `${authorUsername} writes in public`,
  format: 'plain',
  tags: [],
  visibility: 'public',
});

const writer = (id: number, username: string) => ({ id, username, avatarUrl: null, followedAt: '2026-07-01T12:00:00.000Z' });

const conversation = (id: number, writerId: number, username: string, body: string): MockConversation => ({
  id,
  writer: { id: writerId, username, avatarUrl: null },
  lastReadMessageId: id * 10,
  messages: [{ id: id * 10, senderId: writerId, body, createdAt: '2026-11-27T08:00:00.000Z' }],
});

async function signIn(page: Page, conversations: MockConversation[], messageRequests = {}) {
  const setup = await setupMockApp(page, {
    startAuthenticated: true,
    initialEntries: [publicEntry(1, 2, 'maya'), publicEntry(2, 3, 'omar'), publicEntry(3, 4, 'lena')],
    followedUserIds: [2, 4],
    writers: { followers: [writer(2, 'maya'), writer(4, 'lena')] },
    messageRequests,
    conversations,
  });
  setup.state.messages.nextMessageId = 100;
  return setup;
}

test.describe('messages in real time', () => {
  test('shows a message the socket announces in the open conversation, and updates the unread counts', async ({ page }) => {
    const { state, realtime } = await signIn(page, [
      conversation(7, 2, 'maya', 'Did you see the river?'),
      conversation(8, 4, 'lena', 'The book is ready.'),
    ]);
    await page.goto('/messages?conversation=7');
    const thread = page.getByRole('region', { name: 'Conversation with maya' });
    await expect(thread.getByRole('log')).toContainText('Did you see the river?');
    await expect.poll(() => realtime.openCount).toBe(1);
    const social = navGroupButton(page, 'Social');
    await expect(social).not.toHaveAccessibleDescription(/unread/);

    const [withMaya, withLena] = state.messages.conversations;
    withMaya.messages.push({ id: 100, senderId: 2, body: 'Walk on Sunday?', createdAt: '2026-11-28T09:00:00.000Z' });
    realtime.push({ type: 'conversation', conversationId: 7 });

    await expect(thread.getByRole('log').getByRole('listitem').last()).toContainText('Walk on Sunday?', { timeout: PUSHED_WITHIN_MS });
    // Open, it is read at once
    await expect.poll(() => withMaya.lastReadMessageId, { timeout: PUSHED_WITHIN_MS }).toBe(100);

    withLena.messages.push({ id: 101, senderId: 4, body: 'Shall I bring it?', createdAt: '2026-11-28T09:05:00.000Z' });
    realtime.push({ type: 'conversation', conversationId: 8 });

    const lena = page.getByRole('region', { name: 'Conversations' }).getByRole('button', { name: /lena/ });
    await expect(lena).toContainText('Shall I bring it?', { timeout: PUSHED_WITHIN_MS });
    await expect(lena).toContainText('1 new');
    await expect(social).toHaveAccessibleDescription('1 unread message', { timeout: PUSHED_WITHIN_MS });
    await expect(page.getByRole('button', { name: 'Notifications, 1 new' })).toBeVisible({ timeout: PUSHED_WITHIN_MS });
    // The thread still shows maya's conversation, unchanged
    await expect(thread.getByRole('log').getByRole('listitem')).toHaveCount(2);
  });

  test('shows a message request the socket announces in Requests', async ({ page }) => {
    const { state, realtime } = await signIn(page, [], { enabled: true });
    await page.goto('/messages');
    const panel = page.getByRole('region', { name: 'Conversations' });
    await expect(panel.getByText('No conversations yet.')).toBeVisible();
    await expect.poll(() => realtime.openCount).toBe(1);

    state.messages.conversations.push({
      id: 40,
      writer: { id: 3, username: 'omar', avatarUrl: null },
      request: { sentByMe: false, status: 'pending' },
      lastReadMessageId: 0,
      messages: [{ id: 60, senderId: 3, body: 'Your river walk moved me', createdAt: '2026-11-28T08:00:00.000Z' }],
    });
    realtime.push({ type: 'conversation', conversationId: 40 });

    await expect(panel.getByRole('tab', { name: 'Requests (1)' })).toBeVisible({ timeout: PUSHED_WITHIN_MS });
  });

  test('opens the socket again after the server closes it for an expired token, and catches up', async ({ page }) => {
    const { state, realtime } = await signIn(page, [conversation(7, 2, 'maya', 'Did you see the river?')]);
    await page.goto('/messages?conversation=7');
    const thread = page.getByRole('region', { name: 'Conversation with maya' });
    await expect(thread.getByRole('log')).toContainText('Did you see the river?');
    await expect.poll(() => realtime.openCount).toBe(1);

    // A message arrives while the socket is closed; the new socket reads everything again
    await realtime.close(4001, 'Access token expired');
    state.messages.conversations[0].messages.push({ id: 100, senderId: 2, body: 'Still there?', createdAt: '2026-11-28T09:00:00.000Z' });

    await expect.poll(() => realtime.sockets.length, { timeout: PUSHED_WITHIN_MS }).toBe(2);
    await expect(thread.getByRole('log').getByRole('listitem').last()).toContainText('Still there?', { timeout: PUSHED_WITHIN_MS });
  });
});
