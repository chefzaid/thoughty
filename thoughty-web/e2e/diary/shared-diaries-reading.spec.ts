import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';

/**
 * Shared diaries, slice 3 (ADR 0026): Highlights, comfort reads, the reader, random entry, open tasks and the tag
 * manager read the diaries shared with the writer, each entry saying who wrote it, and never another member's locked
 * entry. maya owns Family (7) and writes in it; the reader, TestUser, is its co-writer.
 */
const at = '2026-11-01T09:00:00.000Z';
const TODAY = '2026-11-21';
const maya = { id: 2, username: 'maya', avatarUrl: null };
const family = {
  id: 7, userId: 2, name: 'Family', icon: '🏡', color: null, visibility: 'private' as const, isDefault: false, position: 0, goalType: null,
  goalTarget: null, defaultTemplateId: null, isLocked: false, aiMode: 'on' as const, createdAt: at, coWriterCount: 1, owner: maya, joinedAt: at,
};
const kite: MockEntry = {
  id: 11, userId: 2, authorUsername: 'maya', date: '2025-11-21', index: 1, title: 'Kite day', format: 'markdown',
  content: 'The kids flew a kite\n\n- [ ] Buy more kite string', tags: ['kite', 'gratitude'], visibility: 'private', diaryId: 7,
};
const locked: MockEntry = {
  ...kite, id: 13, title: null, content: 'Maya keeps this one locked\n\n- [ ] A locked task', isLocked: true,
};
const work: MockEntry = { id: 10, date: '2026-11-20', index: 1, content: 'Quarterly review at work', tags: ['work', 'kite'], visibility: 'private', diaryId: 1 };

const asMember = (language: 'en' | 'fr', extra: SetupMockAppOptions = {}): SetupMockAppOptions => ({
  startAuthenticated: true,
  config: { language },
  sharedDiaries: { sharedWithMe: [family] },
  initialEntries: [work, kite, locked],
  ...extra,
});

const axeViolations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

const WORDS = {
  en: {
    writtenBy: 'Written by maya',
    highlights: 'Highlights',
    onThisDay: 'On This Day',
    composer: "What's on your mind?",
    mood: 'Mood (optional)',
    veryLow: 'Very low',
    save: 'Save',
    comfort: 'A few pages you once held close',
    reader: 'Reader',
    random: 'Random entry',
    tasksTitle: 'Open tasks',
    shared: '1 entry by co-writers',
    sharedOnly: /Only co-writers of your shared diaries use this tag/,
    kept: /Renaming or deleting a tag changes your own entries only/,
    deleteTag: 'Delete tag',
    tagName: 'Name',
  },
  fr: {
    writtenBy: 'Écrit par maya',
    highlights: 'Moments forts',
    onThisDay: 'Ce jour-là',
    composer: "Qu'avez-vous à l'esprit ?",
    mood: 'Humeur (facultative)',
    veryLow: 'Très basse',
    save: 'Enregistrer',
    comfort: 'Quelques pages qui vous sont chères',
    reader: 'Lecture',
    random: 'Entrée au hasard',
    tasksTitle: 'Tâches à faire',
    shared: '1 entrée de coauteurs',
    sharedOnly: /Seuls les coauteurs de vos journaux partagés utilisent ce tag/,
    kept: /Renommer ou supprimer un tag ne change que vos propres entrées/,
    deleteTag: 'Supprimer le tag',
    tagName: 'Nom',
  },
} as const;

test.describe('Shared diaries in the reading views', () => {
  for (const language of ['en', 'fr'] as const) {
    const words = WORDS[language];

    test(`Highlights, comfort reads and the reader show another member’s entry with its writer, never a locked one (${language})`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(`${TODAY}T20:00:00`));
      await setupMockApp(page, asMember(language));
      await page.goto('/journal?diary=all');
      await expect(page.locator('#entry-10')).toBeVisible();

      await page.locator('.journal-filter-controls').getByRole('button', { name: words.highlights, exact: true }).click();
      const highlights = page.getByRole('dialog', { name: words.highlights });
      const memory = highlights.locator('.on-this-day .highlight-card');
      await expect(highlights.getByRole('heading', { name: words.onThisDay })).toBeVisible();
      await expect(memory).toHaveCount(1);
      await expect(memory).toContainText(words.writtenBy);
      await expect(highlights.getByText('Maya keeps this one locked')).toHaveCount(0);
      expect(await axeViolations(page, '.thought-of-day-modal')).toEqual([]);

      // maya's entry opens in Family's own view, by its permalink
      await memory.getByRole('button', { name: /The kids flew a kite/ }).click();
      await expect(page).toHaveURL(/diary=7/);
      await expect(page.locator('#entry-11')).toBeVisible();

      // A very low mood offers maya's gratitude entry, saying who wrote it, and the reader shows it so
      await page.goto('/journal?diary=1');
      await page.getByPlaceholder(words.composer).fill('A heavy, grey day.');
      const tags = page.locator('form').first().locator('input[placeholder="tags..."]');
      await tags.fill('days');
      await tags.press('Enter');
      await page.locator('form').first().getByRole('group', { name: words.mood }).getByText(words.veryLow, { exact: true }).click();
      await page.getByRole('button', { name: words.save, exact: true }).click();
      const offer = page.getByRole('region', { name: words.comfort });
      await expect(offer.getByRole('listitem')).toHaveCount(1);
      await expect(offer.getByRole('button', { name: /Kite day/ })).toContainText(words.writtenBy);
      expect(await axeViolations(page, '[data-testid="comfort-reads"]')).toEqual([]);

      await offer.getByRole('button', { name: /Kite day/ }).click();
      const reader = page.getByRole('dialog', { name: words.reader });
      await expect(reader.locator('.entry-reader-author')).toContainText(words.writtenBy);
      await expect(reader).toContainText('The kids flew a kite');
      expect(await axeViolations(page, '.entry-reader')).toEqual([]);
    });

    test(`random entry, open tasks and the tag manager hold the shared diary’s entries, and keep tags per writer (${language})`, async ({ page }) => {
      const { state } = await setupMockApp(page, asMember(language));

      // In Family, the random entry can only be maya's: her locked one is never picked
      await page.goto('/journal?diary=7');
      await page.locator('.journal-filter-controls').getByRole('button', { name: words.random, exact: true }).click();
      await expect(page.locator('#entry-11')).toHaveClass(/highlight-entry/);

      // Family is among the tasks' diaries; maya's task says who wrote it, and the reader ticks it
      await page.goto('/tasks?diary=7');
      await expect(page.getByRole('heading', { level: 1, name: words.tasksTitle })).toBeVisible();
      const task = page.getByRole('article');
      await expect(task).toHaveCount(1);
      await expect(task).toContainText(words.writtenBy);
      await expect(page.getByText('A locked task')).toHaveCount(0);
      expect(await axeViolations(page, '.open-tasks-page')).toEqual([]);
      await task.getByRole('checkbox', { name: 'Buy more kite string' }).check();
      await expect.poll(() => state.taskRequests.map((request) => request.entryId)).toEqual([11]);

      // The tag manager counts maya's entries apart: a tag only she uses is hers to rename or delete
      await page.goto('/tags');
      const gratitude = page.locator('.tag-manager-row', { has: page.locator('input[name="tag-name-gratitude"]') });
      await expect(gratitude).toContainText(words.shared);
      await expect(gratitude).toContainText(words.sharedOnly);
      await expect(gratitude.getByRole('textbox', { name: `${words.tagName} gratitude` })).toHaveAttribute('readonly', '');
      await expect(gratitude.getByRole('button', { name: `${words.deleteTag} gratitude` })).toHaveCount(0);
      await expect(page.getByText(words.kept)).toBeVisible();
      const kiteRow = page.locator('.tag-manager-row', { has: page.locator('input[name="tag-name-kite"]') });
      await expect(kiteRow).toContainText(words.shared);
      await expect(kiteRow.getByRole('button', { name: `${words.deleteTag} kite` })).toBeVisible();
      expect(await axeViolations(page, '.tag-manager-grid')).toEqual([]);
    });
  }
});
