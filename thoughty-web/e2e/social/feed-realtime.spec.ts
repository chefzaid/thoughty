import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';
import { goToView } from '../support/navigation';

/**
 * Public entries in real time, through the socket mock (`support/mockRealtime.ts`): with the socket open the app
 * polls the bell only every five minutes and an open entry's comments not at all, so what shows here within a few
 * seconds came from the push. A push only says that something changed; the app reads it from the mock API.
 */
const PUSHED_WITHIN_MS = 5_000;

const publicEntry = (id: number, userId: number, authorUsername: string, content: string, extra: Partial<MockEntry> = {}): MockEntry => ({
  id,
  userId,
  authorUsername,
  date: `2026-11-${String(10 + id).padStart(2, '0')}`,
  index: 1,
  content,
  format: 'plain',
  tags: [],
  visibility: 'public',
  ...extra,
});

const MINE = publicEntry(1, 1, 'TestUser', 'The river was quiet today', { likeCount: 2 });
const MAYA = publicEntry(2, 2, 'maya', 'Maya writes about the harbour');

async function signIn(page: Page, options: SetupMockAppOptions = {}) {
  const setup = await setupMockApp(page, {
    startAuthenticated: true,
    initialEntries: [MINE, MAYA],
    followedUserIds: [2],
    ...options,
  });
  return setup;
}

/** Waits for the feed's first page: an entry added before it loads would come with it instead of the banner. */
async function expectFeedLoaded(page: Page) {
  await expect(page.locator('.feed-entry', { hasText: 'Maya writes about the harbour' })).toBeVisible();
}

async function expectNoAxeViolations(page: Page, selector: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include(selector)
    .analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('public entries in real time', () => {
  test('offers the new entries of a followed writer without moving the feed, and shows them on request', async ({ page }) => {
    const { state, realtime } = await signIn(page);
    await page.goto('/journal');
    await goToView(page, 'Feed');
    await expectFeedLoaded(page);
    await expect.poll(() => realtime.openCount).toBe(1);

    state.entries.push(publicEntry(3, 2, 'maya', 'Maya is back from the islands', { createdAt: '2026-11-28T09:00:00.000Z' }));
    realtime.push({ type: 'feed' });

    const banner = page.locator('.feed-new-entries');
    await expect(banner).toContainText('New entries from writers you follow', { timeout: PUSHED_WITHIN_MS });
    // Nothing moved: the new entry waits until asked for
    await expect(page.getByText('Maya is back from the islands')).toHaveCount(0);
    await expectNoAxeViolations(page, '.feed-new-entries');

    await banner.getByRole('button', { name: 'Show' }).click();

    await expect(page.locator('.feed-entry').first()).toContainText('Maya is back from the islands');
    await expect(banner).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Feed', level: 1 })).toBeFocused();
  });

  test('offers an entry published while the socket was closed once it reconnects', async ({ page }) => {
    const { state, realtime } = await signIn(page);
    // Each check for new entries (one entry of the Following tab), with how many sockets had opened when it was sent
    const requests = { unreadMessages: 0, checks: [] as number[] };
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname === '/api/conversations/unread') requests.unreadMessages += 1;
      if (url.pathname === '/api/entries/feed' && url.searchParams.get('limit') === '1') requests.checks.push(realtime.sockets.length);
    });
    // The feed's first page waits until the resync of the socket opening has been read (the unread messages are
    // read on load and again on it): that resync is checked once the page shows, and offers nothing it shows
    let releaseFeed = () => undefined as void;
    const feedHeld = new Promise<void>((resolve) => {
      releaseFeed = resolve;
    });
    await page.route(/\/api\/entries\/feed\?.*limit=10/, async (route) => {
      await feedHeld;
      await route.fallback();
    });
    await page.goto('/feed');
    await expect.poll(() => realtime.openCount).toBe(1);
    await expect.poll(() => requests.unreadMessages).toBeGreaterThanOrEqual(2);
    releaseFeed();
    await expectFeedLoaded(page);
    await expect.poll(() => requests.checks).toEqual([1]);
    const banner = page.locator('.feed-new-entries');
    await expect(banner).toHaveCount(0);

    // The access token expired; Maya publishes before the socket is back, and the push about it is lost
    await realtime.close(4001);
    state.entries.push(publicEntry(3, 2, 'maya', 'Maya is back from the islands', { createdAt: '2026-11-28T09:00:00.000Z' }));

    await expect(banner).toContainText('New entries from writers you follow', { timeout: PUSHED_WITHIN_MS });
    expect(realtime.sockets).toHaveLength(2);
    expect(requests.checks).toEqual([1, 2]);
    await expect(page.getByText('Maya is back from the islands')).toHaveCount(0);

    await banner.getByRole('button', { name: 'Show' }).click();
    await expect(page.locator('.feed-entry').first()).toContainText('Maya is back from the islands');
    await expect(banner).toHaveCount(0);
  });

  test('offers them in French, in quiet mode and the light theme, with no number', async ({ page }) => {
    const { state, realtime } = await signIn(page, { config: { language: 'fr', quietMode: true, theme: 'light' } });
    await page.goto('/journal');
    await goToView(page, 'Fil public', 'fr');
    await expectFeedLoaded(page);
    await expect.poll(() => realtime.openCount).toBe(1);

    state.entries.push(publicEntry(3, 2, 'maya', 'Maya est rentrée des îles', { createdAt: '2026-11-28T09:00:00.000Z' }));
    realtime.push({ type: 'feed' });
    realtime.push({ type: 'feed' });

    const banner = page.locator('.feed-new-entries');
    await expect(banner).toHaveText('Nouvelles entrées des auteurs que vous suivezAfficher', { timeout: PUSHED_WITHIN_MS });
    await expectNoAxeViolations(page, '.feed-new-entries');
    await banner.getByRole('button', { name: 'Afficher' }).click();
    await expect(page.getByText('Maya est rentrée des îles')).toBeVisible();
  });

  test('rings the bell at once when someone likes, comments or follows', async ({ page }) => {
    const { state, realtime } = await signIn(page);
    await page.goto('/feed');
    await expect(page.getByRole('button', { name: 'Notifications', exact: true })).toBeVisible();
    await expect.poll(() => realtime.openCount).toBe(1);

    state.notifications.push({
      id: 'entryLike:1:2',
      type: 'entryLike',
      createdAt: '2026-11-28T09:00:00.000Z',
      unread: true,
      actor: { id: 2, username: 'maya', avatarUrl: null },
      entry: { id: 1, date: MINE.date, index: 1, title: null },
      comment: null,
      conversation: null,
      moderation: null, aiAccess: null, diary: null,
    });
    realtime.push({ type: 'activity' });

    await expect(page.getByRole('button', { name: 'Notifications, 1 new' })).toBeVisible({ timeout: PUSHED_WITHIN_MS });
  });

  for (const language of ['en', 'fr'] as const) {
    test(`keeps an open entry's comments and likes up to date in ${language === 'en' ? 'English' : 'French'}`, async ({ page }) => {
      const { state, realtime } = await signIn(page, {
        config: { language },
        comments: [{ id: 1, entryId: 1, userId: 2, username: 'maya', content: 'Lovely river', createdAt: '2026-11-21T09:00:00.000Z' }],
      });
      await page.goto('/feed?entry=1');
      const card = page.locator('.feed-entry', { hasText: 'The river was quiet today' });
      await expect(card.getByText('Lovely river')).toBeVisible();
      await expect(card.locator('.feed-like.own')).toContainText('2');
      await expect.poll(() => realtime.openCount).toBe(1);

      state.comments.push({ id: 2, entryId: 1, userId: 3, username: 'omar', content: 'I walked there too', createdAt: '2026-11-28T09:00:00.000Z' });
      state.entries.find((entry) => entry.id === 1)!.likeCount = 3;
      realtime.push({ type: 'entry', entryId: 2 });
      realtime.push({ type: 'entry', entryId: 1 });

      await expect(card.getByText('I walked there too')).toBeVisible({ timeout: PUSHED_WITHIN_MS });
      await expect(card.locator('.feed-like.own')).toContainText('3');
      await expect(card.getByRole('button', { name: language === 'en' ? 'Comments (2)' : 'Commentaires (2)' })).toBeVisible();
      await expectNoAxeViolations(page, '.feed-entry');
    });
  }
});
