import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import type { MockConversation } from '../support/mockApp.routes.messages';
import type { MockEntry } from '../support/mockApp.shared';
import { goToView } from '../support/navigation';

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

/** A request omar sent the reader, who does not follow him back. */
const omarsRequest: MockConversation = {
  id: 40,
  writer: { id: 3, username: 'omar', avatarUrl: null },
  request: { sentByMe: false, status: 'pending' },
  lastReadMessageId: 0,
  messages: [{ id: 60, senderId: 3, body: 'Your river walk moved me', createdAt: '2026-11-28T08:00:00.000Z' }],
};

async function signIn(page: Page, { language = 'en' as 'en' | 'fr', requests = [] as MockConversation[] } = {}) {
  const setup = await setupMockApp(page, {
    startAuthenticated: true,
    config: { language },
    initialEntries: [publicEntry(1, 2, 'maya'), publicEntry(2, 3, 'omar')],
    // Maya takes message requests; neither she nor omar follows the reader back
    messageRequests: { enabled: false, acceptingWriterIds: [2] },
    conversations: requests.map((request) => ({ ...request, messages: [...request.messages] })),
  });
  setup.state.messages.nextMessageId = 100;
  setup.state.messages.nextConversationId = 50;
  return setup;
}

const axeViolations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

const fitsTheScreen = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe('message requests', () => {
  test('turns message requests on in Profile, beside followers by approval', async ({ page }) => {
    const { state } = await signIn(page);
    await page.goto('/profile');

    const toggle = page.getByRole('switch', { name: "Accept message requests from writers I don't follow back" });
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('switch', { name: 'Followers by approval' })).toBeVisible();
    expect(await axeViolations(page, '.profile-section:has([role="switch"])')).toEqual([]);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('status').filter({ hasText: 'Message requests are on.' })).toBeAttached();
    await expect.poll(() => state.messages.requestsEnabled).toBe(true);
  });

  test('writes to a writer from the feed as a message request, then waits for her to accept it', async ({ page }) => {
    const { state } = await signIn(page);
    await page.goto('/feed');

    await page.getByRole('button', { name: 'More for maya' }).click();
    await page.getByRole('menuitem', { name: 'Write to maya' }).click();
    const dialog = page.getByRole('dialog', { name: 'Write to maya' });
    await expect(dialog).toContainText('this goes as a message request');
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await dialog.getByRole('textbox', { name: 'Your message' }).fill('Your morning pages inspire me');
    await dialog.getByRole('button', { name: 'Send' }).click();

    await expect(page).toHaveURL(/\/messages\?conversation=50$/);
    const thread = page.getByRole('region', { name: 'Conversation with maya' });
    await expect(thread.getByRole('log')).toContainText('Your morning pages inspire me');
    await expect(thread.getByRole('note')).toHaveText('Your message request is waiting for maya to accept it. You can write again once they do.');
    await expect(thread.getByRole('textbox')).toHaveCount(0);
    expect(state.messages.conversations[0]?.request).toEqual({ sentByMe: true, status: 'pending' });

    // Omar does not take requests: he answers as any writer who cannot be written to
    await page.goto('/feed');
    await page.getByRole('button', { name: 'More for omar' }).click();
    await page.getByRole('menuitem', { name: 'Write to omar' }).click();
    await page.getByRole('dialog').getByRole('textbox').fill('Hello');
    await page.getByRole('dialog').getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('You can’t write to omar for now.');
  });

  test('keeps a request in its own tab, out of the unread count, until accepted', async ({ page }) => {
    const { state } = await signIn(page, { requests: [omarsRequest] });
    await page.goto('/journal');
    await goToView(page, 'Messages');

    const panel = page.getByRole('region', { name: 'Conversations' });
    await expect(panel.getByText('No conversations yet.')).toBeVisible();
    await expect(page.getByRole('navigation')).not.toContainText('unread message');
    await panel.getByRole('tab', { name: 'Requests (1)' }).click();
    expect(await axeViolations(page, '.messages-page')).toEqual([]);
    await panel.getByRole('list', { name: 'Message requests' }).getByRole('button', { name: /omar/ }).click();

    const thread = page.getByRole('region', { name: 'Conversation with omar' });
    await expect(thread.getByRole('note')).toContainText('omar doesn’t follow you back and sent you a message request.');
    await expect(thread.getByRole('button', { name: 'Delete conversation' })).toHaveCount(0);
    expect(await axeViolations(page, '.messages-page')).toEqual([]);
    await thread.getByRole('button', { name: 'Accept' }).click();

    await expect(thread.getByRole('textbox', { name: 'Message to omar' })).toBeVisible();
    await expect(panel.getByRole('tab')).toHaveCount(2);
    await panel.getByRole('tab', { name: 'Conversations' }).click();
    await expect(panel.getByRole('button', { name: /omar/ })).toBeVisible();
    await thread.getByRole('textbox').fill('Thank you!');
    await thread.getByRole('textbox').press('Enter');
    await expect(thread.getByRole('log')).toContainText('Thank you!');
    expect(state.messages.conversations[0]?.request).toEqual({ sentByMe: false, status: 'accepted' });
  });

  test('declines or blocks from a request in French on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const { state } = await signIn(page, { language: 'fr', requests: [omarsRequest] });
    await page.goto('/journal');
    await goToView(page, 'Messages', 'fr');

    const panel = page.getByRole('region', { name: 'Conversations' });
    await panel.getByRole('tab', { name: 'Demandes (1)' }).click();
    expect(await fitsTheScreen(page)).toBe(true);
    expect(await axeViolations(page, '.messages-page')).toEqual([]);
    await panel.getByRole('button', { name: /omar/ }).click();

    const thread = page.getByRole('region', { name: 'Conversation avec omar' });
    await expect(thread.getByRole('button', { name: 'Accepter' })).toBeVisible();
    expect(await fitsTheScreen(page)).toBe(true);
    expect(await axeViolations(page, '.messages-page')).toEqual([]);

    await thread.getByRole('button', { name: 'Bloquer omar' }).click();
    const blocking = page.getByRole('alertdialog', { name: 'Bloquer omar ?' });
    await expect(blocking).toContainText('La demande est refusée');
    await blocking.getByRole('button', { name: 'Annuler' }).click();

    await thread.getByRole('button', { name: 'Refuser' }).click();
    const declining = page.getByRole('alertdialog', { name: 'Refuser cette demande ?' });
    await expect(declining).toContainText('omar n’est pas averti');
    expect(await axeViolations(page, '[role="alertdialog"]')).toEqual([]);
    await declining.getByRole('button', { name: 'Refuser' }).click();

    await expect(panel.getByText(/Aucune demande de message/)).toBeVisible();
    expect(state.messages.conversations).toEqual([]);
    expect(await fitsTheScreen(page)).toBe(true);
  });
});
