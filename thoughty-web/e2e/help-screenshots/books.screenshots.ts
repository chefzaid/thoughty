import type { Page } from '@playwright/test';

import { mockDiary } from '../support/mockApp.diaries';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { demoOptions, openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for books and the memoir (`npm run help:screenshots`): the book converter, its page
 * preview and version history over the demo writer's garden diary, printing an entry, and the guided memoir in a
 * diary of its own (this week's question, interview mode and simple mode).
 */

const WORDS = {
  en: {
    book: 'The garden year',
    memoirDiary: 'My memoir',
    answer: 'A narrow stone house at the end of the lane, with a fig tree outside my window and the smell of bread from the bakery below.',
    followUps: ['Who lived in the house with you?', 'What did the bakery sound like in the early morning?'],
  },
  fr: {
    book: 'Une année au jardin',
    memoirDiary: 'Mes mémoires',
    answer: 'Une maison de pierre étroite au bout de la ruelle, avec un figuier devant ma fenêtre et l’odeur du pain de la boulangerie d’en bas.',
    followUps: ['Qui vivait dans la maison avec vous ?', 'Quels bruits venaient de la boulangerie au petit matin ?'],
  },
  es: {
    book: 'Un año en el huerto',
    memoirDiary: 'Mis memorias',
    answer: 'Una casa de piedra estrecha al final del callejón, con una higuera delante de mi ventana y el olor a pan de la panadería de abajo.',
    followUps: ['¿Quién vivía contigo en la casa?', '¿Cómo sonaba la panadería a primera hora de la mañana?'],
  },
} as const;

const bookSection = (page: Page) => page.locator('#book-section');

/** The book converter on the garden diary, titled, as the writer would fill it. */
async function openBook(page: Page, language: DemoLanguage) {
  const mock = await openDemo(page, language, '/import-export?diary=3&section=book', {}, { history: true });
  await bookSection(page).getByLabel(label(language, 'bookTitleLabel')).fill(WORDS[language].book);
  return mock;
}

/** The memoir started a few weeks ago in a diary of its own, with weekly questions on Mondays. */
async function openMemoir(page: Page, language: DemoLanguage, path: string) {
  const diaries = [...demoOptions(language).diaries!, mockDiary({ id: 4, name: WORDS[language].memoirDiary, icon: '📖', color: '#F59E0B' })];
  return openDemo(page, language, path, {
    diaries,
    memoirProgram: { diaryId: 4, deliveryWeekday: 1, timeZone: 'Europe/Paris', startedAt: '2026-04-20T07:00:00.000Z', nextDeliveryAt: '2026-05-18T07:00:00.000Z' },
  });
}

const SHOTS: Record<string, Shot> = {
  'book-converter': async (page, language) => {
    await openBook(page, language);
    const section = bookSection(page);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    // From the section's title to the source, title and author: what a book starts from
    await saveHelpScreenshot(page, language, 'book-converter', [section.getByRole('heading', { name: label(language, 'book'), exact: true }), section.getByLabel(label(language, 'bookAuthorLabel'))], { padding: 16 });
  },
  'book-options': async (page, language) => {
    await openBook(page, language);
    const section = bookSection(page);
    // The format and chapter choices, the options under them and the buttons that preview, download and save the book
    const choices = section.locator('.book-options-grid--settings');
    await saveHelpScreenshot(page, language, 'book-options', [choices, section.locator('.book-checkbox-row'), section.getByRole('button', { name: label(language, 'createBookVersion') })], { padding: 16 });
  },
  'book-preview': async (page, language) => {
    await openBook(page, language);
    await bookSection(page).getByRole('button', { name: label(language, 'bookPagePreview') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'bookPagePreviewTitle') });
    await expect(dialog.getByTestId('book-preview-page-text')).toContainText(WORDS[language].book);
    await dialog.getByRole('button', { name: label(language, 'bookPagePreviewNext') }).click();
    await dialog.getByRole('button', { name: label(language, 'bookPagePreviewNext') }).click();
    await expect(dialog.getByRole('toolbar').getByRole('status')).toContainText('3');
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'book-preview', dialog, { padding: 0 });
  },
  'book-versions': async (page, language) => {
    const { state } = await openBook(page, language);
    const section = bookSection(page);
    // The first version a week before the newest garden entry, the second with it
    const newest = state.entries.findIndex((entry) => entry.diaryId === 3);
    const [held] = state.entries.splice(newest, 1);
    await section.getByRole('button', { name: label(language, 'createBookVersion') }).click();
    await expect(section.getByText(label(language, 'bookVersionNumber').replace('{version}', '1'))).toBeVisible();
    state.entries.push(held!);
    await section.getByRole('button', { name: label(language, 'updateBookVersion') }).click();
    await expect(section.getByText(label(language, 'bookVersionNumber').replace('{version}', '2'))).toBeVisible();
    // Made on days before the demo's today, then shown again
    state.bookVersions[0]!.createdAt = '2026-05-10T18:20:00.000Z';
    state.bookVersions[1]!.createdAt = '2026-04-26T17:05:00.000Z';
    await page.reload();
    const history = section.locator('.book-version-history');
    await expect(history.locator('.book-version-item')).toHaveCount(2);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'book-versions', history, { padding: 16 });
  },
  'print-dialog': async (page, language) => {
    await openDemo(page, language, '/journal');
    await entryCard(page, 1).getByRole('button', { name: label(language, 'moreActions') }).click();
    await page.getByRole('menuitem', { name: label(language, 'printEntry') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'printEntryTitle') });
    await expect(dialog).toBeVisible();
    await saveHelpScreenshot(page, language, 'print-dialog', dialog, { padding: 0 });
  },
  'memoir-week': async (page, language) => {
    await openMemoir(page, language, '/memoir');
    const week = page.getByRole('region', { name: label(language, 'memoirThisWeek') });
    await expect(week.getByRole('button', { name: label(language, 'memoirSkip') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'memoir-week', week, { padding: 12 });
  },
  'memoir-follow-ups': async (page, language) => {
    await openMemoir(page, language, '/memoir');
    await page.route('**/api/memoir/follow-ups', (route) => route.fulfill({ json: { questions: WORDS[language].followUps } }));
    const week = page.getByRole('region', { name: label(language, 'memoirThisWeek') });
    await week.getByRole('button', { name: label(language, 'memoirAnswerQuestion'), exact: true }).click();
    await week.getByLabel(label(language, 'memoirYourAnswer')).fill(WORDS[language].answer);
    const interview = week.getByRole('group', { name: label(language, 'memoirFollowUpsTitle') });
    await interview.getByRole('button', { name: label(language, 'memoirFollowUpsAsk') }).click();
    await expect(interview.getByRole('listitem')).toHaveCount(2);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'memoir-follow-ups', [week.getByLabel(label(language, 'memoirYourAnswer')), interview], { padding: 16 });
  },
  'simple-memoir': async (page, language) => {
    await page.setViewportSize({ width: 820, height: 700 });
    await openMemoir(page, language, '/memoir/simple');
    const record = page.getByRole('button', { name: label(language, 'memoirRecord') });
    await expect(record).toBeVisible();
    await page.mouse.move(0, 0);
    // From the question's line to the way back to the full app, with room around them
    await saveHelpScreenshot(page, language, 'simple-memoir', [page.locator('.simple-memoir-eyebrow'), page.getByText(label(language, 'memoirSimpleFullApp'))], { padding: 32 });
  },
};

describeShots(SHOTS);
