import type { Page } from '@playwright/test';

import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';
import { setupMockApp } from '../support/mockApp';
import { readerListsOf, seedReaderLists } from '../support/mockApp.routes.audiences';
import type { MockEntry } from '../support/mockApp.shared';

const writer = (id: number, username: string) => ({ id, username, avatarUrl: null, followedAt: '2026-07-01T12:00:00.000Z' });
const followers = [writer(2, 'maya'), writer(3, 'omar'), writer(4, 'lena')];
const family = {
  id: 7,
  name: 'Family',
  members: [{ id: 2, username: 'maya', avatarUrl: null }],
  entryCount: 0,
  createdAt: '2026-07-01T12:00:00.000Z',
};

const axeViolations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

const entry = (overrides: Partial<MockEntry> & Pick<MockEntry, 'id' | 'content'>): MockEntry => ({
  date: '2026-07-14',
  index: 1,
  format: 'plain',
  tags: ['home'],
  visibility: 'private',
  diaryId: 1,
  ...overrides,
});

test.describe('entries shared with selected people', () => {
  test('shares a new entry with a list from the composer, and changes who reads it from its card, at phone width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const { state } = await setupMockApp(page, { startAuthenticated: true, writers: { followers } });
    seedReaderLists(state, [family]);
    await page.goto('/journal');

    await page.getByPlaceholder("What's on your mind?").fill('Sunday lunch at grandma’s.');
    const form = page.locator('form').first();
    await form.locator('input[placeholder="tags..."]').fill('home');
    await form.locator('input[placeholder="tags..."]').press('Enter');
    const choose = form.getByRole('button', { name: 'Share with selected people' });
    await expect(choose).toHaveAttribute('aria-pressed', 'false');
    await choose.click();

    const dialog = page.getByRole('dialog', { name: 'Share with selected people' });
    await expect(dialog).toContainText('No one is told they were left out');
    await expect(dialog.getByRole('checkbox', { name: /Family/ })).toBeVisible();
    await expect(dialog.getByRole('checkbox')).toHaveCount(4);
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await dialog.getByRole('button', { name: 'Share' }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Choose at least one person or list to share this entry with.');
    await dialog.getByRole('checkbox', { name: /Family/ }).check();
    await dialog.getByRole('button', { name: 'Share' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(choose).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await expect.poll(() => state.entries.find((saved) => saved.content === 'Sunday lunch at grandma’s.')).toMatchObject({
      visibility: 'selected',
      audience: { readerIds: [], listIds: [7] },
    });
    const card = page.locator('[id^="entry-"]', { hasText: 'Sunday lunch at grandma’s.' });
    const visibility = card.getByTitle('Selected people - only the followers you chose can see');
    await visibility.click();
    const audience = page.getByRole('dialog', { name: 'Share with selected people' });
    await expect(audience.getByRole('checkbox', { name: /Family/ })).toBeChecked();
    await audience.getByRole('checkbox', { name: 'omar' }).check();
    await audience.getByRole('button', { name: 'Share' }).click();
    await expect(audience).toHaveCount(0);
    await expect.poll(() => state.entries.find((saved) => saved.content === 'Sunday lunch at grandma’s.')?.audience).toEqual({
      readerIds: [3],
      listIds: [7],
    });

    await visibility.click();
    await page.getByRole('dialog', { name: 'Share with selected people' }).getByRole('button', { name: 'Make private' }).click();
    await expect.poll(() => state.entries.find((saved) => saved.content === 'Sunday lunch at grandma’s.')?.visibility).toBe('private');
  });

  test('marks an entry shared with the reader, and the writer’s own, in the feed, in French at phone width', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr' },
      followedUserIds: [5],
      initialEntries: [
        entry({ id: 1, userId: 5, authorUsername: 'Noor', content: 'Pour vous seulement', visibility: 'selected', audience: { readerIds: [1], listIds: [] } }),
        entry({ id: 2, userId: 5, authorUsername: 'Noor', content: 'Pour quelqu’un d’autre', visibility: 'selected', audience: { readerIds: [9], listIds: [] } }),
        entry({ id: 3, content: 'Mon entrée choisie', visibility: 'selected', audience: { readerIds: [2], listIds: [] } }),
      ],
    });
    await page.goto('/feed');

    const shared = page.locator('.feed-entry', { hasText: 'Pour vous seulement' });
    await expect(shared.locator('.feed-audience-mark')).toHaveText('Partagée avec vous');
    // Nobody is told they were left out: the entry is simply not there
    await expect(page.getByText('Pour quelqu’un d’autre')).toHaveCount(0);
    expect(await axeViolations(page, '.feed-entry')).toEqual([]);

    await page.getByRole('button', { name: 'Mes entrées publiques' }).click();
    await expect(page.locator('.feed-entry', { hasText: 'Mon entrée choisie' }).locator('.feed-audience-mark')).toHaveText('Personnes choisies');
  });

  test('makes, changes and deletes a list of followers in Profile, warning when entries use it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      writers: { followers },
      initialEntries: [entry({ id: 11, content: 'For the family', visibility: 'selected', audience: { readerIds: [], listIds: [7] } })],
    });
    seedReaderLists(state, [family]);
    await page.goto('/profile');

    const section = page.locator('.reader-lists');
    const lists = section.getByRole('list', { name: 'Lists of followers' });
    await expect(lists).toContainText('Family');
    await expect(lists).toContainText('maya');
    await expect(lists).toContainText('Used by 1 entry');
    expect(await axeViolations(page, '.reader-lists')).toEqual([]);

    await section.getByRole('button', { name: 'New list' }).click();
    await section.getByLabel('Name').fill('Friends');
    await section.getByRole('checkbox', { name: 'omar' }).check();
    await section.getByRole('checkbox', { name: 'lena' }).check();
    expect(await axeViolations(page, '.reader-lists')).toEqual([]);
    await section.getByRole('button', { name: 'Make list' }).click();
    await expect(lists).toContainText('omar, lena');
    expect(readerListsOf(state).map((list) => list.name)).toEqual(['Family', 'Friends']);

    await section.getByRole('button', { name: 'Edit Family' }).click();
    await section.getByRole('checkbox', { name: 'lena' }).check();
    await section.getByRole('button', { name: 'Save list' }).click();
    await expect(lists.getByRole('listitem').filter({ hasText: 'Family' })).toContainText('maya, lena');

    await section.getByRole('button', { name: 'Delete Family' }).click();
    const confirm = page.getByRole('alertdialog');
    await expect(confirm).toContainText('1 entry is shared with it: its members will no longer read it');
    await confirm.getByRole('button', { name: 'Delete' }).click();
    await expect(lists).not.toContainText('Family');
    await expect.poll(() => state.entries.find((saved) => saved.id === 11)?.audience?.listIds).toEqual([]);
  });

  test('chooses the readers of the entries selected in bulk, and keeps the lists in French', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr' },
      writers: { followers },
      initialEntries: [entry({ id: 21, content: 'Première' }), entry({ id: 22, content: 'Deuxième', date: '2026-07-13' })],
    });
    seedReaderLists(state, [family]);
    await page.goto('/profile');
    const section = page.locator('.reader-lists');
    await expect(section.getByRole('list', { name: 'Listes d’abonnés' })).toContainText('Utilisée par 0 entrée');
    expect(await axeViolations(page, '.reader-lists')).toEqual([]);

    await page.goto('/journal');
    await page.getByRole('button', { name: 'Sélectionner', exact: true }).click();
    await page.locator('#entry-21 input[type="checkbox"]').check();
    await page.locator('#entry-22 input[type="checkbox"]').check();
    await page.getByRole('button', { name: 'Partager avec des personnes choisies' }).last().click();
    const dialog = page.getByRole('dialog', { name: 'Partager avec des personnes choisies' });
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await dialog.getByRole('checkbox', { name: 'maya' }).check();
    await dialog.getByRole('button', { name: 'Partager' }).click();
    await expect.poll(() => state.entries.filter((saved) => saved.id > 20).map((saved) => saved.visibility)).toEqual(['selected', 'selected']);
    expect(state.entries.find((saved) => saved.id === 21)?.audience).toEqual({ readerIds: [2], listIds: [] });
  });

  test('discusses an entry shared with selected people only with a writer it is shared with', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      followedUserIds: [2, 3],
      writers: { followers: [writer(2, 'maya'), writer(3, 'omar')] },
      initialEntries: [
        entry({ id: 31, content: 'Only for maya', title: 'For maya', visibility: 'selected', audience: { readerIds: [2], listIds: [] } }),
        entry({ id: 32, userId: 2, authorUsername: 'maya', content: 'Maya in public', visibility: 'public', date: '2026-07-10' }),
        entry({ id: 33, userId: 3, authorUsername: 'omar', content: 'Omar in public', visibility: 'public', date: '2026-07-11' }),
      ],
    });
    state.messages.nextConversationId = 20;
    await page.goto('/journal');

    const card = page.locator('#entry-31');
    await card.getByRole('button', { name: 'Discuss this entry' }).click();
    await card.getByRole('menu', { name: 'Discuss this entry' }).getByRole('menuitem', { name: 'Discuss with someone' }).click();
    const dialog = page.getByRole('dialog', { name: 'Discuss with someone' });
    await expect(dialog).toContainText('This entry is shared with selected people');
    // Omar follows back but was not chosen
    await expect(dialog.getByRole('radio')).toHaveCount(1);
    await expect(dialog.getByRole('radio', { name: 'maya' })).toBeVisible();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);

    await dialog.getByLabel('Your message').fill('Just for you');
    await dialog.getByRole('radio', { name: 'maya' }).check();
    await dialog.getByRole('button', { name: 'Send and open the conversation' }).click();
    await expect(page).toHaveURL(/\/messages\?conversation=20$/);
    expect(state.messages.conversations[0]?.messages[0]).toEqual(expect.objectContaining({ entryId: 31 }));
  });
});
