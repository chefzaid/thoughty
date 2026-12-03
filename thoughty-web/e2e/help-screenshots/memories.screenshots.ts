import type { Page } from '@playwright/test';

import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { composer, describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for highlights and memories (`npm run help:screenshots`), over the demo writer's
 * whole journal (`demoHistory.ts`): Highlights and its On this day, a time capsule being sealed and one still
 * sealed, the reread reminder, the reader, the comfort reads after a very low mood, and the life eras.
 */

const filterBar = (page: Page) => page.locator('.journal-filter-controls');

const WORDS = {
  en: {
    capsule: { title: 'For next spring', text: 'Dear me in a year: did the beans come up? Are you still walking by the river on Sundays?' },
    low: 'A heavy day. Everything felt too much and I could not settle to anything.',
    tags: { letters: 'letters', reflection: 'reflection' },
  },
  fr: {
    capsule: { title: 'Pour le printemps prochain', text: 'Cher moi dans un an : les haricots ont-ils levé ? Marches-tu encore au bord de la rivière le dimanche ?' },
    low: 'Une journée lourde. Tout me semblait trop, et je n’arrivais à me poser sur rien.',
    tags: { letters: 'lettres', reflection: 'réflexion' },
  },
  es: {
    capsule: { title: 'Para la próxima primavera', text: 'Querido yo dentro de un año: ¿salieron las judías? ¿Sigues paseando junto al río los domingos?' },
    low: 'Un día pesado. Todo me parecía demasiado y no conseguía centrarme en nada.',
    tags: { letters: 'cartas', reflection: 'reflexión' },
  },
} as const;

async function openJournal(page: Page, language: DemoLanguage) {
  await openDemo(page, language, '/journal?diary=all', {}, { history: true });
  await expect(entryCard(page, 1)).toBeVisible();
}

async function openHighlights(page: Page, language: DemoLanguage) {
  // The usual width, tall enough for the dialog (85% of the window) to show its first sections whole
  await page.setViewportSize({ width: 1024, height: 2000 });
  await openJournal(page, language);
  await filterBar(page).getByRole('button', { name: label(language, 'highlights'), exact: true }).click();
  const dialog = page.locator('.thought-of-day-modal');
  await expect(dialog.getByRole('heading', { name: label(language, 'onThisDay') })).toBeVisible();
  return dialog;
}

/** Runs `shot` with Node's random numbers drawn from a fixed sequence, for the mock routes that shuffle. */
async function withFixedRandom(shot: () => Promise<void>) {
  const random = Math.random;
  let seed = 100_000;
  Math.random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  try {
    await shot();
  } finally {
    Math.random = random;
  }
}

const SHOTS: Record<string, Shot> = {
  'highlights-dialog': async (page, language) => {
    const dialog = await openHighlights(page, language);
    await page.mouse.move(0, 0);
    // The sections that come first: the capsule just opened, today's birthday and the entry to reread
    const reread = dialog.locator('.highlight-section').filter({ hasText: label(language, 'rereadHighlightsTitle') });
    await saveHelpScreenshot(page, language, 'highlights-dialog', [dialog.locator('.thought-of-day-header'), reread], { padding: 12 });
  },
  'on-this-day': async (page, language) => {
    const dialog = await openHighlights(page, language);
    const section = dialog.locator('.highlight-section').filter({ has: page.getByRole('heading', { name: label(language, 'onThisDay') }) });
    // The last section: scrolled to the end, so the dialog's padding (not the page behind it) frames its bottom
    await dialog.locator('.thought-of-day-body').evaluate((body) => body.scrollTo({ top: body.scrollHeight }));
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'on-this-day', section, { padding: 8 });
  },
  'time-capsule-composer': async (page, language) => {
    await openJournal(page, language);
    await page.getByLabel(label(language, 'entryTitleLabel')).fill(WORDS[language].capsule.title);
    await page.getByPlaceholder(label(language, 'whatsOnYourMind')).fill(WORDS[language].capsule.text);
    const seal = composer(page).getByRole('checkbox', { name: label(language, 'timeCapsuleSeal') });
    await seal.check();
    const field = seal.locator('xpath=ancestor::div[contains(@class, "space-y-2")][1]');
    await expect(field.getByLabel(label(language, 'timeCapsuleOpensOn'))).toHaveValue('2027-05-14');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await saveHelpScreenshot(page, language, 'time-capsule-composer', field, { padding: 16 });
  },
  'time-capsule-sealed-card': async (page, language) => {
    await openJournal(page, language);
    const card = page.locator('[id^="entry-"]').filter({ has: page.getByRole('region', { name: label(language, 'timeCapsuleSealedLabel') }) });
    await expect(card).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'time-capsule-sealed-card', card);
  },
  'reread-reminder-dialog': async (page, language) => {
    await openJournal(page, language);
    await entryCard(page, 2).getByRole('button', { name: label(language, 'moreActions') }).click();
    await page.getByRole('menuitem', { name: label(language, 'rereadRemindAction') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'rereadDialogTitle') });
    await dialog.getByRole('button', { name: label(language, 'rereadInAMonth') }).click();
    await expect(dialog.getByLabel(label(language, 'rereadDateLabel'))).toHaveValue('2026-06-14');
    await saveHelpScreenshot(page, language, 'reread-reminder-dialog', dialog, { padding: 16 });
  },
  'entry-reader': async (page, language) => {
    await page.setViewportSize({ width: 1024, height: 520 });
    await openJournal(page, language);
    // Reading the letters: the capsule opened yesterday (the one still sealed is never read)
    const tags = filterBar(page).getByPlaceholder(label(language, 'filterTagsPlaceholder'));
    await tags.fill(WORDS[language].tags.letters);
    await tags.press('Enter');
    await expect(entryCard(page, 1)).toHaveCount(0);
    await filterBar(page).getByRole('button', { name: label(language, 'readerOpen') }).click();
    const reader = page.getByRole('dialog', { name: label(language, 'readerTitle') });
    await expect(reader.getByRole('heading', { level: 3 })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'entry-reader', reader, { padding: 0 });
  },
  'comfort-reads-card': async (page, language) => withFixedRandom(async () => {
    await openJournal(page, language);
    await page.getByPlaceholder(label(language, 'whatsOnYourMind')).fill(WORDS[language].low);
    const tags = composer(page).getByPlaceholder(label(language, 'tagPickerPlaceholder'));
    await tags.fill(WORDS[language].tags.reflection);
    await tags.press('Enter');
    await composer(page).getByRole('radio', { name: label(language, 'moodLevel1'), exact: true }).check({ force: true });
    await composer(page).getByRole('button', { name: label(language, 'save'), exact: true }).click();
    const card = page.getByRole('region', { name: label(language, 'comfortReadsTitle') });
    await expect(card.getByRole('listitem')).toHaveCount(3);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'comfort-reads-card', card, { padding: 12 });
  }),
  'life-eras-profile': async (page, language) => {
    await page.setViewportSize({ width: 1024, height: 1000 });
    await openDemo(page, language, '/profile#life-eras', {}, { history: true });
    const section = page.locator('#life-eras');
    await expect(section.getByRole('listitem')).toHaveCount(3);
    // The link to the section focuses its heading; the picture shows it at rest
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-eras-profile', section, { padding: 12 });
  },
};

describeShots(SHOTS);
