import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import { mockDiary } from '../support/mockApp.diaries';
import type { MockAppState, MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';

/**
 * Shared diaries, slice 2 (ADR 0026): maya owns Family (7) and writes in it with the reader, TestUser. Each member's
 * browser has its own mock API; what one writes reaches the other's through `mirror`, as the database would hold it,
 * and the socket push only says that the diary changed, as the API's does.
 */
const at = '2026-11-01T09:00:00.000Z';
const PUSHED_WITHIN_MS = 5_000;
const maya = { id: 2, username: 'maya', avatarUrl: null };
const me = { id: 1, username: 'TestUser', avatarUrl: null };
const family = {
  id: 7, userId: 2, name: 'Family', icon: '🏡', color: null, visibility: 'private' as const, isDefault: false, position: 0, goalType: null,
  goalTarget: null, defaultTemplateId: null, isLocked: false, aiMode: 'on' as const, createdAt: at, coWriterCount: 1, owner: maya, joinedAt: at,
};
const kite: MockEntry = {
  id: 11, userId: 2, authorUsername: 'maya', date: '2026-11-21', index: 1, title: 'Kite day', content: 'The kids flew a kite', tags: ['family'],
  visibility: 'private', diaryId: 7,
};
const mine: MockEntry = {
  id: 12, date: '2026-11-22', index: 1, content: 'After [[2026-11-21#1@maya]], we baked a pie', tags: ['family'], visibility: 'private', diaryId: 7,
};
const work: MockEntry = { id: 10, date: '2026-11-20', index: 1, content: 'Quarterly review at work', tags: ['work'], visibility: 'private', diaryId: 1 };
const locked: MockEntry = { ...kite, id: 13, date: '2026-11-19', title: null, content: 'Maya keeps this one locked', isLocked: true };

const asMember = (language: 'en' | 'fr', extra: SetupMockAppOptions = {}): SetupMockAppOptions => ({
  startAuthenticated: true,
  config: { language },
  sharedDiaries: { sharedWithMe: [family] },
  initialEntries: [work, kite, mine, locked],
  ...extra,
});

const axeViolations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

/** Copies Family's entries from one member's mock API to the other's, each saying who wrote it. */
function mirror(from: MockAppState, to: MockAppState): void {
  const written = from.entries
    .filter((entry) => entry.diaryId === family.id)
    .map((entry) => ({ ...structuredClone(entry), userId: entry.userId ?? from.user.id, authorUsername: entry.authorUsername ?? from.user.username }));
  to.entries = [...to.entries.filter((entry) => entry.diaryId !== family.id), ...written];
}

test.describe('Shared diaries together', () => {
  test('two members see each other’s new, edited and deleted entries without reloading, and a removed member stops', async ({ page, browser }) => {
    const mine = await setupMockApp(page, asMember('en', { initialEntries: [kite] }));
    const mayaContext = await browser.newContext();
    const mayaPage = await mayaContext.newPage();
    const hers = await setupMockApp(mayaPage, {
      startAuthenticated: true,
      user: { id: 2, username: 'maya' },
      diaries: [mockDiary({ id: 20, userId: 2, name: 'Mine', isDefault: true }), mockDiary({ id: 7, userId: 2, name: 'Family', icon: '🏡' })],
      sharedDiaries: {
        members: { 7: [{ writer: maya, role: 'owner', status: 'active', invitedAt: at, joinedAt: at }, { writer: me, role: 'coWriter', status: 'active', invitedAt: at, joinedAt: at }] },
      },
      initialEntries: [{ ...kite, userId: undefined, authorUsername: undefined }],
    });
    hers.state.nextEntryId = 100;

    await page.goto('/journal?diary=7');
    await mayaPage.goto('/journal?diary=7');
    await expect(page.locator('#entry-11')).toContainText('The kids flew a kite');
    await expect(mayaPage.locator('#entry-11')).toContainText('Written by you');
    await expect.poll(() => mine.realtime.openCount).toBe(1);
    await expect.poll(() => hers.realtime.openCount).toBe(1);

    // maya writes: the reader's open view shows it, from the push, without reloading
    await mayaPage.getByPlaceholder("What's on your mind?").fill('Pancakes for everyone this morning');
    await mayaPage.locator('form').first().locator('input[placeholder="tags..."]').fill('family');
    await mayaPage.locator('form').first().locator('input[placeholder="tags..."]').press('Enter');
    await mayaPage.getByRole('button', { name: 'Save', exact: true }).click();
    await expect.poll(() => hers.state.entries.length).toBe(2);
    mirror(hers.state, mine.state);
    mine.realtime.push({ type: 'diary', diaryId: 7 });
    const pancakes = page.locator('#entry-100');
    await expect(pancakes).toContainText('Pancakes for everyone this morning', { timeout: PUSHED_WITHIN_MS });
    await expect(pancakes).toContainText('Written by maya');

    // The reader edits maya's entry: maya's view shows the change
    const kiteCard = page.locator('#entry-11');
    await kiteCard.getByTitle('Edit').click();
    await kiteCard.locator('textarea').first().fill('The kids flew a red kite');
    await kiteCard.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => mine.state.entries.find((entry) => entry.id === 11)?.content).toBe('The kids flew a red kite');
    mirror(mine.state, hers.state);
    hers.realtime.push({ type: 'diary', diaryId: 7 });
    await expect(mayaPage.locator('#entry-11')).toContainText('The kids flew a red kite', { timeout: PUSHED_WITHIN_MS });

    // maya deletes hers: it leaves the reader's view
    await mayaPage.locator('#entry-100').getByLabel('More actions').click();
    await mayaPage.getByRole('menuitem', { name: 'Delete' }).click();
    await mayaPage.locator('div.fixed.inset-0.z-50').getByRole('button', { name: 'Delete' }).click();
    await expect.poll(() => hers.state.entries.some((entry) => entry.id === 100)).toBe(false);
    mirror(hers.state, mine.state);
    mine.realtime.push({ type: 'diary', diaryId: 7 });
    await expect(pancakes).toHaveCount(0, { timeout: PUSHED_WITHIN_MS });
    expect(await axeViolations(page, '#entry-11')).toEqual([]);

    // maya removes the reader: the push is the last they hear of Family, which leaves their journal
    mine.state.sharedDiaries.sharedWithMe = [];
    mine.state.entries = mine.state.entries.filter((entry) => entry.diaryId !== family.id);
    mine.realtime.push({ type: 'diary', diaryId: 7 });
    await expect(page.getByRole('button', { name: /Family/ })).toHaveCount(0, { timeout: PUSHED_WITHIN_MS });
    await expect(page.locator('#entry-11')).toHaveCount(0);

    await mayaPage.goto('about:blank');
    await mayaContext.close();
  });

  for (const language of ['en', 'fr'] as const) {
    const words = language === 'en'
      ? { writtenBy: 'Written by maya', search: 'Search entries' }
      : { writtenBy: 'Écrit par maya', search: 'Rechercher dans les entrées' };

    test(`All Diaries, the word search and the calendar hold the shared entries with their writer, nothing locked (${language})`, async ({ page }) => {
      await setupMockApp(page, asMember(language));
      await page.goto('/journal?diary=all');

      await expect(page.locator('#entry-11')).toContainText(words.writtenBy);
      await expect(page.locator('#entry-10')).toContainText('Quarterly review at work');
      await expect(page.getByText('Maya keeps this one locked')).toHaveCount(0);
      expect(await axeViolations(page, '#entry-11')).toEqual([]);

      await page.getByRole('textbox', { name: words.search, exact: true }).fill('kite');
      await expect(page.locator('#entry-11')).toContainText(words.writtenBy);
      await expect(page.locator('#entry-10')).toHaveCount(0);

      await page.goto('/journal?diary=all&layout=calendar&month=2026-11');
      await expect(page.getByText('Kite day').first()).toBeVisible();
    });

    test(`a permalink opens another member’s entry in the shared diary, and its links and backlinks follow its writer (${language})`, async ({ page }) => {
      await setupMockApp(page, asMember(language));
      await page.goto('/journal?entry=11');

      // In Family's own view, not All Diaries
      await expect(page.locator('#entry-11')).toContainText(words.writtenBy);
      await expect(page).toHaveURL(/diary=7/);
      await expect(page.locator('#entry-10')).toHaveCount(0);

      // The reader's link names maya's entry; maya's entry lists it among its backlinks, by its writer
      await page.locator('#entry-12').getByRole('button', { name: '[[2026-11-21#1@maya]]' }).click();
      await expect(page.locator('#entry-11')).toBeInViewport();
      const backlinks = page.locator('#entry-11').getByRole('button', { name: /we baked a pie/ });
      await expect(backlinks).toBeVisible();
      await backlinks.click();
      await expect(page.locator('#entry-12')).toBeInViewport();
      expect(await axeViolations(page, '#entry-11')).toEqual([]);
    });
  }

  test('adds a picture to another member’s entry and takes it off again, in French', async ({ page }) => {
    const { state } = await setupMockApp(page, asMember('fr'));
    await page.goto('/journal?diary=7');

    const card = page.locator('#entry-11');
    await card.getByTitle('Modifier').click();
    await card.locator('input[type="file"]').setInputFiles({ name: 'cerf-volant.png', mimeType: 'image/png', buffer: Buffer.from('png') });
    await card.getByRole('button', { name: 'Enregistrer' }).click();
    await expect.poll(() => state.entries.find((entry) => entry.id === 11)?.attachments?.map((file) => file.original_filename)).toEqual([
      'cerf-volant.png',
    ]);
    await expect(card.getByText('cerf-volant.png')).toBeVisible();
    expect(await axeViolations(page, '#entry-11')).toEqual([]);

    await card.getByTitle('Modifier').click();
    await card.getByRole('button', { name: 'Supprimer la pièce jointe cerf-volant.png' }).click();
    await card.getByRole('button', { name: 'Enregistrer' }).click();
    await expect.poll(() => state.entries.find((entry) => entry.id === 11)?.attachments ?? []).toEqual([]);
  });
});
