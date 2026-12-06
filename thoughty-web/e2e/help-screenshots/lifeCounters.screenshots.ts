import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking slice 8 (`npm run help:screenshots`): a counter of the demo journal's
 * walks and garden days beside Happiness, with the notes of January's happiness under its grid; and the check-in's
 * earlier periods and its reflection, on the demo's day (14 May 2026).
 */

const WORDS = {
  en: { area: 'Outdoors', happiness: 'Happiness', counter: 'Days outside', tags: ['walks', 'garden'], note: 'Spring at last.' },
  fr: { area: 'Plein air', happiness: 'Bonheur', counter: 'Jours dehors', tags: ['balades', 'jardin'], note: 'Enfin le printemps.' },
  es: { area: 'Aire libre', happiness: 'Felicidad', counter: 'Días fuera', tags: ['paseos', 'huerto'], note: 'Por fin la primavera.' },
} as const;

const at = '2026-01-05T09:00:00.000Z';

/** Outdoors: Happiness each month since January (rated in January only), and a counter of the walks and garden entries. */
function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  const metric = { areaId: 1, subAreaId: null, helpText: null, unit: null, labels: [], archived: false, startsOn: '2026-01-01' };
  const value = (metricId: number, period: string, number: number) => ({ metricId, period, value: number, text: null, notApplicable: false });
  return {
    areas: [{ id: 1, name: words.area, icon: '🌿', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [
      { ...metric, id: 6, name: words.happiness, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5, position: 0 },
      {
        ...metric, id: 7, name: words.counter, type: 'counter', frequency: 'month', direction: 'higher', minValue: 0, maxValue: null, position: 1,
        checkIn: false, counterTags: [...words.tags], counterPersonIds: [], counterGroups: [],
      },
    ],
    values: [value(6, '2026-01', 3), value(7, '2026-01', 2), value(7, '2026-02', 4), value(7, '2026-03', 7), value(7, '2026-04', 9)],
    entryLinks: [{ id: 1, entryId: 2, metricId: 6, period: '2026-01', logItemId: null }],
  };
}

const SHOTS: Record<string, Shot> = {
  'life-tracking-counter': async (page, language) => {
    await openDemo(page, language, '/life/1', { config: { lifeTracking: true }, life: life(language) });
    const blocks = page.locator('.life-grid-block');
    await expect(blocks).toHaveCount(2);
    await expect(blocks.nth(1).locator('td.life-grid-counted')).toHaveCount(1);
    await expect(blocks.nth(0).locator('td.life-grid-noted')).toHaveCount(1);
    await blocks.nth(0).locator('td.life-grid-noted input').click();
    await expect(page.locator('.life-cell-notes .life-note')).toHaveCount(1);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-counter', [blocks.nth(0), blocks.nth(1)], { padding: 12 });
  },
  'life-tracking-reflection': async (page, language) => {
    await openDemo(page, language, '/life/check-in', { config: { lifeTracking: true }, life: life(language) });
    const earlier = page.locator('details.life-checkin-earlier');
    await earlier.locator('summary').click();
    // February and March, since January's value
    await expect(earlier.locator('input.life-checkin-input')).toHaveCount(2);
    await page.getByRole('button', { name: { en: 'Write a reflection', fr: 'Écrire une réflexion', es: 'Escribir una reflexión' }[language] }).click();
    await expect(page.locator('.life-note-form textarea')).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-reflection', [earlier, page.locator('.life-note-form').locator('xpath=ancestor::section[1]')], { padding: 12 });
  },
};

describeShots(SHOTS);
