import type { Page } from '@playwright/test';

import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { demoOptions, openDemo, type DemoLanguage } from './demoJournal';
import { composer, describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for the writing tools around the composer and the entries (`npm run help:screenshots`):
 * a prompt card, quick capture, an entry's More actions menu, the bulk bar, a reply to an old entry, the open tasks page
 * and a place on an entry, over the demo journal.
 */

const WORDS = {
  en: {
    note: 'Idea for the garden: a bench under the plum tree.\nAsk Sam if he still has the old planks.',
    reply: 'A week later, lunch breaks have become a habit.',
    place: 'The old lighthouse',
    trip: 'Three days by the sea, and the lighthouse at sunrise at last.',
    plan: { title: 'Weekend plan', content: '- [x] Repot the basil\n- [ ] Plan the coast trip\n- [ ] Buy string for the peas' },
  },
  fr: {
    note: 'Idée pour le jardin : un banc sous le prunier.\nDemander à Sam s’il a encore les vieilles planches.',
    reply: 'Une semaine plus tard, la pause déjeuner est devenue une habitude.',
    place: 'Le vieux phare',
    trip: 'Trois jours au bord de la mer, et enfin le phare au lever du soleil.',
    plan: { title: 'Programme du week-end', content: '- [x] Rempoter le basilic\n- [ ] Préparer la côte\n- [ ] Acheter de la ficelle pour les petits pois' },
  },
  es: {
    note: 'Idea para el huerto: un banco debajo del ciruelo.\nPreguntar a Sam si todavía tiene las tablas viejas.',
    reply: 'Una semana después, el descanso para comer se ha convertido en costumbre.',
    place: 'El faro viejo',
    trip: 'Tres días junto al mar y, por fin, el faro al amanecer.',
    plan: { title: 'Plan del fin de semana', content: '- [x] Trasplantar la albahaca\n- [ ] Preparar el viaje a la costa\n- [ ] Comprar cuerda para los guisantes' },
  },
} as const;

/** The weekend plan's tag in each language. */
const PLAN_TAG: Record<DemoLanguage, string> = { en: 'plans', fr: 'plans', es: 'planes' };

/** The hard day of May 8 (`demoJournal.ts`), the entry a reply looks back on. */
const HARD_DAY = 5;

/** The demo journal with a weekend plan whose tasks are still to do, beside the morning's own. */
function withPlan(language: DemoLanguage) {
  const demo = demoOptions(language);
  const plan = {
    id: 6, index: 1, date: '2026-05-11', visibility: 'private' as const, format: 'markdown' as const, diaryId: 1, tags: [PLAN_TAG[language]],
    ...WORDS[language].plan,
  };
  return { initialEntries: [...(demo.initialEntries ?? []), plan] };
}

/** The composer's text field, plain or Markdown. */
const textField = (page: Page, language: DemoLanguage) => page.getByPlaceholder(label(language, 'whatsOnYourMind'));

const SHOTS: Record<string, Shot> = {
  'prompt-card': async (page, language) => {
    // The same card every run: the deck draws with Math.random
    await page.addInitScript(() => { Math.random = () => 0.42; });
    await openDemo(page, language, '/journal');
    await composer(page).getByRole('button', { name: label(language, 'promptCardsDraw') }).click();
    const panel = page.getByRole('dialog', { name: label(language, 'promptCardsTitle') });
    await expect(panel.getByRole('button', { name: label(language, 'writeAboutThis') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'prompt-card', panel, { padding: 16 });
  },
  'quick-capture': async (page, language) => {
    await openDemo(page, language, '/journal');
    await page.getByRole('button', { name: label(language, 'quickCapture'), exact: true }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'quickCapture') });
    await dialog.getByRole('textbox').fill(WORDS[language].note);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'quick-capture', dialog, { padding: 16 });
  },
  'entry-more-actions': async (page, language) => {
    await openDemo(page, language, '/journal');
    // The newest entry, so the menu opens over the entries below it
    const card = entryCard(page, 1);
    await expect(page.locator('.markdown-content[aria-busy="true"]')).toHaveCount(0);
    await card.getByRole('button', { name: label(language, 'moreActions') }).click();
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: label(language, 'delete') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'entry-more-actions', [card, menu], { padding: 8 });
  },
  'bulk-bar': async (page, language) => {
    await openDemo(page, language, '/journal');
    await expect(page.locator('.markdown-content[aria-busy="true"]')).toHaveCount(0);
    await page.getByRole('button', { name: label(language, 'bulkModeEnter'), exact: true }).click();
    const boxes = page.getByRole('checkbox', { name: label(language, 'bulkSelectEntry') });
    await boxes.nth(1).check();
    await boxes.nth(2).check();
    const bar = page.locator('.sticky').filter({ has: page.getByRole('button', { name: label(language, 'bulkClearSelection'), exact: true }) });
    await expect(bar).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'bulk-bar', [bar, entryCard(page, 2)], { padding: 8 });
  },
  'entry-reply': async (page, language) => {
    await openDemo(page, language, '/journal');
    await expect(page.locator('.markdown-content[aria-busy="true"]')).toHaveCount(0);
    await entryCard(page, HARD_DAY).getByTitle(label(language, 'writeReply'), { exact: true }).click();
    const text = textField(page, language);
    await expect(text).toHaveValue(/\[\[2026-05-08#1\]\]/);
    await text.press('End');
    await page.keyboard.type(WORDS[language].reply);
    await text.blur();
    await expect(composer(page).getByText(label(language, 'composerDraftSaved'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'entry-reply', composer(page));
  },
  'open-tasks': async (page, language) => {
    await openDemo(page, language, '/tasks', withPlan(language));
    const list = page.locator('.open-tasks-list');
    await expect(list.locator('.open-tasks-entry')).toHaveCount(2);
    await list.getByRole('checkbox', { name: new RegExp(WORDS[language].plan.content.split('\n')[1]!.slice(6)) }).check();
    await expect(list.locator('.open-tasks-item.is-done')).toHaveCount(1);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'open-tasks', page.locator('.open-tasks-page'), { padding: 8 });
  },
  'entry-place': async (page, language) => {
    await openDemo(page, language, '/journal', { config: { entryLocation: true } });
    await textField(page, language).fill(WORDS[language].trip);
    await composer(page).getByLabel(label(language, 'entryLocationLabel'), { exact: true }).fill(WORDS[language].place);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'entry-place', composer(page));
  },
};

describeShots(SHOTS);
