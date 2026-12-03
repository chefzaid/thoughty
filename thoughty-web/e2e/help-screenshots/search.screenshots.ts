import type { Page } from '@playwright/test';

import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for search and filters (`npm run help:screenshots`), over the demo writer's
 * whole journal (`demoHistory.ts`): a word search, filters set together, the saved searches and the calendar.
 */

const filterBar = (page: Page) => page.locator('.journal-filter-controls');
const WORDS = { en: { search: 'garden', tag: 'walks' }, fr: { search: 'jardin', tag: 'balades' }, es: { search: 'huerto', tag: 'paseos' } } as const;

async function openJournal(page: Page, language: DemoLanguage, path = '/journal?diary=all') {
  await openDemo(page, language, path, {}, { history: true });
  await expect(page.locator('#entry-1')).toBeVisible();
}

const SHOTS: Record<string, Shot> = {
  'journal-search': async (page, language) => {
    await openJournal(page, language);
    const search = page.getByRole('textbox', { name: label(language, 'searchEntriesLabel') });
    await search.fill(WORDS[language].search);
    await expect(page.locator('#main-content mark').first()).toBeVisible();
    // The search bar with its help and order, down to the first entry found, its matches marked
    await saveHelpScreenshot(page, language, 'journal-search', [filterBar(page), page.locator('[id^="entry-"]').first()]);
  },
  'journal-filters': async (page, language) => {
    await openJournal(page, language);
    const tags = filterBar(page).getByPlaceholder(label(language, 'filterTagsPlaceholder'));
    await tags.fill(WORDS[language].tag);
    await tags.press('Enter');
    await filterBar(page).getByRole('combobox', { name: label(language, 'moodFilterLabel') }).selectOption('4,5');
    await filterBar(page).getByRole('combobox', { name: label(language, 'eraFilterLabel') }).selectOption({ index: 3 });
    await page.mouse.click(1000, 790);
    await expect(page.locator('#entry-1')).toHaveCount(0);
    // The search and filter rows, without the tools below them
    const reset = filterBar(page).getByRole('button', { name: label(language, 'resetFilters') });
    await saveHelpScreenshot(page, language, 'journal-filters', [filterBar(page).locator('> div').first(), reset], { padding: 8 });
  },
  'saved-searches-dialog': async (page, language) => {
    await openJournal(page, language);
    await filterBar(page).getByRole('button', { name: label(language, 'savedSearches') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'savedSearches') });
    await expect(dialog.getByRole('listitem')).toHaveCount(3);
    await saveHelpScreenshot(page, language, 'saved-searches-dialog', dialog, { padding: 16 });
  },
  'journal-calendar': async (page, language) => {
    await openJournal(page, language);
    await page.getByRole('group', { name: label(language, 'journalLayout') }).getByRole('button', { name: label(language, 'journalLayoutCalendar') }).click();
    const calendar = page.locator('.journal-calendar');
    await expect(calendar.getByRole('grid')).toBeVisible();
    await expect(calendar.getByText(label(language, 'calendarLoading'))).toHaveCount(0);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'journal-calendar', calendar, { padding: 8 });
  },
};

describeShots(SHOTS);
