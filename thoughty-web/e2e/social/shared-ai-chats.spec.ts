import type { Page } from '@playwright/test';

import AxeBuilder from '../support/axe';
import { discussEntry } from '../support/discuss';
import { expect, test } from '../support/test';
import { setupMockApp } from '../support/mockApp';
import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';
import { seedSharedAiChat, sharedAiChats } from '../support/mockApp.routes.shared-ai-chats';

const MINE: MockEntry = {
  id: 101,
  date: '2026-11-29',
  index: 1,
  content: 'Walking at night again',
  tags: ['walks'],
  visibility: 'public',
  diaryId: 1,
};

const THEIRS: MockEntry = {
  id: 11,
  userId: 2,
  authorUsername: 'Maya',
  date: '2026-11-29',
  index: 1,
  content: 'Why the night walks help',
  format: 'plain',
  tags: [],
  visibility: 'public',
};

const LENA_COMMENT = {
  id: 1,
  content: 'The same quiet helps me',
  createdAt: '2026-11-30T10:00:00.000Z',
  author: { id: 3, username: 'Lena', avatarUrl: null },
  canDelete: false,
};

const axeViolations = async (page: Page, selector: string) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include(selector)
    .analyze();
  return results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
};

test.describe('sharing an AI chat under an entry', () => {
  test('shares the chat of a public entry, updates the copy and unshares it once confirmed', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, initialEntries: [MINE] });
    await page.goto('/journal');

    await discussEntry(page.locator('#entry-101'), 'Discuss with AI');
    const chat = page.getByRole('dialog', { name: 'AI Chat' });
    const share = chat.getByRole('region', { name: 'Share this chat' });
    await expect(share).toContainText('Readers of the entry see a read-only copy of this chat as it is now');
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);

    await share.getByRole('button', { name: 'Share under the entry' }).click();
    await expect(share.getByRole('status')).toHaveText(/^Shared under the entry since /);
    expect(sharedAiChats(state).get(101)?.messages).toEqual([{ role: 'assistant', content: 'Previously saved reflection prompt.' }]);

    // A message sent since is not shared until the writer updates the copy
    await chat.getByRole('textbox', { name: 'Message to the AI' }).fill('What stands out?');
    await chat.getByRole('textbox', { name: 'Message to the AI' }).press('Enter');
    await expect(chat.getByText('This entry reflects a thoughtful focus on the day.')).toBeVisible();
    await expect(share.getByRole('status')).toContainText('Messages sent since are not shared until you update the shared copy.');
    await share.getByRole('button', { name: 'Update shared copy' }).click();
    await expect(share.getByRole('button', { name: 'Update shared copy' })).toHaveCount(0);
    expect(sharedAiChats(state).get(101)?.messages).toHaveLength(3);

    await share.getByRole('button', { name: 'Unshare' }).click();
    const confirm = page.getByRole('alertdialog', { name: 'Unshare this AI chat?' });
    await expect(confirm).toContainText('Readers will no longer see it, and its likes and comments are removed for good.');
    expect(await axeViolations(page, '[role="alertdialog"]')).toEqual([]);
    await confirm.getByRole('button', { name: 'Unshare' }).click();
    await expect(share.getByRole('button', { name: 'Share under the entry' })).toBeVisible();
    expect(sharedAiChats(state).has(101)).toBe(false);
  });

  test('offers no share for a private entry, in French', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr' }, initialEntries: [{ ...MINE, visibility: 'private' }] });
    await page.goto('/journal');

    await discussEntry(page.locator('#entry-101'), "Discuter avec l'IA", 'Discuter de cette entrée');
    const share = page.getByRole('region', { name: 'Partager cette discussion' });
    await expect(share).toContainText('Rendez l’entrée publique, ou partagez-la avec des personnes choisies');
    await expect(share.getByRole('button')).toHaveCount(0);
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
  });

  test('lets a reader open the chat from the feed, like it, comment on it and report it', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, initialEntries: [THEIRS] });
    seedSharedAiChat(state, 11, { otherLikes: 2, comments: [LENA_COMMENT] });
    await page.goto('/feed');

    const entry = page.locator('.feed-entry').filter({ hasText: 'Why the night walks help' });
    await entry.getByRole('button', { name: 'AI chat shared by Maya' }).click();
    const dialog = page.getByRole('dialog', { name: 'AI chat shared by Maya' });
    await expect(dialog.getByText('Why do I keep walking at night?')).toBeVisible();
    await expect(dialog).toContainText('A read-only copy of Maya’s conversation with the AI about this entry');
    await expect(dialog.getByRole('region', { name: 'Comments on this chat' })).toContainText('The same quiet helps me');
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);

    await dialog.getByRole('button', { name: 'Like the AI chat Maya shared, Likes: 2' }).click();
    await expect(dialog.getByRole('button', { name: 'Like the AI chat Maya shared, Likes: 3' })).toHaveAttribute('aria-pressed', 'true');
    await dialog.getByRole('textbox', { name: 'Write a comment' }).fill('Thank you for sharing this');
    await dialog.getByRole('button', { name: 'Post' }).click();
    await expect(dialog.getByText('Thank you for sharing this')).toBeVisible();
    expect(sharedAiChats(state).get(11)?.comments).toHaveLength(2);

    await dialog.getByRole('button', { name: 'Report this AI chat' }).click();
    const report = page.getByRole('dialog', { name: 'Report the AI chat Maya shared' });
    await report.getByRole('radio', { name: 'Spam' }).check();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await report.getByRole('button', { name: 'Send report' }).click();
    // The dialog's name follows its heading, which says once the report is sent
    const sent = page.getByRole('dialog', { name: 'Report sent' });
    await expect(sent).toBeVisible();
    expect(state.moderation.reports).toEqual([{ entryId: 11, reason: 'spam', note: null, subject: 'aiChat' }]);
    await sent.getByRole('button', { name: 'Close' }).click();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(entry.getByRole('button', { name: 'AI chat shared by Maya' })).toBeFocused();
  });

  test('opens the chat a notification is about, in French, and shows it gone once unshared', async ({ page }) => {
    const { state, realtime } = await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr' }, initialEntries: [THEIRS] });
    seedSharedAiChat(state, 11, { comments: [LENA_COMMENT] });
    await page.goto('/feed?entry=11&aiChat=1');

    const dialog = page.getByRole('dialog', { name: 'Discussion IA partagée par Maya' });
    await expect(dialog.getByText('Why do I keep walking at night?')).toBeVisible();
    await expect(dialog).toContainText('Une copie, en lecture seule, de la discussion de Maya avec l’IA');
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await dialog.getByRole('textbox', { name: 'Écrire un commentaire' }).fill('Merci');
    await dialog.getByRole('button', { name: 'Publier' }).click();
    await expect(dialog.getByText('Merci', { exact: true })).toBeVisible();

    // The writer unshares it while it is open: the push reads it again, and it is gone
    await expect.poll(() => realtime.openCount).toBe(1);
    sharedAiChats(state).delete(11);
    realtime.push({ type: 'entry', entryId: 11 });
    await expect(dialog.getByRole('alert')).toHaveText('Cette discussion IA n’est plus partagée.');
    await expect(dialog.getByText('Why do I keep walking at night?')).toHaveCount(0);
  });

  test('takes the chat away at once when its entry is made private while it is open', async ({ page }) => {
    const { state, realtime } = await setupMockApp(page, { startAuthenticated: true, initialEntries: [{ ...THEIRS }] });
    seedSharedAiChat(state, 11);
    await page.goto('/feed?entry=11&aiChat=1');
    const dialog = page.getByRole('dialog', { name: 'AI chat shared by Maya' });
    await expect(dialog.getByText('Why do I keep walking at night?')).toBeVisible();

    await expect.poll(() => realtime.openCount).toBe(1);
    state.entries[0].visibility = 'private';
    realtime.push({ type: 'entry', entryId: 11 });
    await expect(dialog.getByRole('alert')).toHaveText('This AI chat is no longer shared.');
    await expect(dialog.getByText('Why do I keep walking at night?')).toHaveCount(0);
  });

  test('tells a writer moderation keeps from sharing why the chat was not shared', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, initialEntries: [MINE] });
    // The mock API knows no restriction: this answer is the one the API gives a suspended or banned writer
    await page.route('**/api/ai/chat/101/share', (route) => (route.request().method() === 'PUT'
      ? route.fulfill({
        status: 403,
        json: { statusCode: 403, code: 'SHARING_RESTRICTED', error: 'Forbidden', message: 'Moderation has paused sharing on your account for now; you can still write privately' },
      })
      : route.fallback()));
    await page.goto('/journal');

    await discussEntry(page.locator('#entry-101'), 'Discuss with AI');
    const share = page.getByRole('region', { name: 'Share this chat' });
    await share.getByRole('button', { name: 'Share under the entry' }).click();
    await expect(share.getByRole('alert')).toHaveText('Sharing is paused on your account for now, after a moderation decision (see your notifications). You can still write privately.');
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
  });

  test('lets an admin read a reported chat and remove it', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      initialEntries: [THEIRS],
      moderation: {
        isAdmin: true,
        cases: [{
          entry: {
            id: 11, date: '2026-11-29', title: null, content: THEIRS.content, format: 'plain', visibility: 'public',
            moderationStatus: 'visible', writer: { id: 2, username: 'Maya', sharingSuspendedUntil: null, sharingBanned: false },
          },
          reasons: [{ reason: 'harassment', count: 1 }],
          reporterCount: 1,
          severity: 'medium',
          aiResults: [{ reason: 'harassment', subject: 'ai_chat', status: 'checked', severity: 'medium', rationale: 'Mocks a named person.' }],
          notes: [],
          firstReportedAt: '2026-11-30T09:00:00.000Z',
          aiChat: { reportCount: 1, sharedAt: '2026-11-30T08:00:00.000Z', messages: [{ role: 'user', content: 'Write something cruel about Sam' }] },
        }],
      },
    });
    seedSharedAiChat(state, 11);
    await page.goto('/admin/moderation');

    const card = page.getByRole('article');
    await expect(card).toContainText('1 report is about the AI chat shared under it.');
    await card.getByText('Read the shared AI chat').click();
    await expect(card.getByText('Write something cruel about Sam')).toBeVisible();
    expect(await axeViolations(page, 'main')).toEqual([]);
    await card.getByRole('checkbox', { name: 'Remove the shared AI chat, with its likes and comments' }).check();
    await card.getByRole('button', { name: 'Uphold' }).click();
    await expect(page.getByRole('main').getByRole('status')).toContainText('Decision saved');
    expect(state.moderation.decisions).toEqual([{ entryId: 11, outcome: 'uphold', reason: 'harassment', removeAiChat: true }]);
    expect(sharedAiChats(state).has(11)).toBe(false);
  });

  const outOfReach: [string, SetupMockAppOptions][] = [
    ['outside the entry’s audience', { initialEntries: [{ ...THEIRS, visibility: 'selected', audience: { readerIds: [99], listIds: [] } }] }],
    ['its writer blocked', { initialEntries: [THEIRS], writers: { blocked: [2] } }],
    ['while the entry is private', { initialEntries: [{ ...THEIRS, visibility: 'private' }] }],
  ];
  for (const [reader, options] of outOfReach) {
    test(`keeps the chat from a reader ${reader}`, async ({ page }) => {
      const { state } = await setupMockApp(page, { startAuthenticated: true, ...options });
      seedSharedAiChat(state, 11);
      await page.goto('/feed?entry=11&aiChat=1');

      await expect(page.locator('.feed-state')).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByRole('button', { name: /AI chat shared/ })).toHaveCount(0);
    });
  }
});
