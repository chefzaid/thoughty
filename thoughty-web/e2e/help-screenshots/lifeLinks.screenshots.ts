import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking's links and check-ins (slice 7, `npm run help:screenshots`): the
 * check-in on the demo's day (14 May 2026), and a Health area's notes and the entries of its diary and tags.
 */

const WORDS = {
  en: { area: 'Health', happiness: 'Happiness', sleep: 'Sleep', energy: 'Energy', walked: 'Walked outside', tag: 'walks',
    labels: ['Awful', 'Bad', 'Average', 'Good', 'Excellent'] },
  fr: { area: 'Santé', happiness: 'Bonheur', sleep: 'Sommeil', energy: 'Énergie', walked: 'Sorti marcher', tag: 'balades',
    labels: ['Terrible', 'Mauvais', 'Moyen', 'Bon', 'Excellent'] },
  es: { area: 'Salud', happiness: 'Felicidad', sleep: 'Sueño', energy: 'Energía', walked: 'Salí a caminar', tag: 'paseos',
    labels: ['Terrible', 'Mal', 'Normal', 'Bien', 'Excelente'] },
} as const;

const at = '2026-01-05T09:00:00.000Z';

/**
 * Health: Happiness each month, Sleep each day and Energy each week since January, Walked outside each day; April's
 * happiness and last week's energy filled, yesterday's sleep left empty; the river walk and the hard day are notes.
 */
function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  const labels = words.labels.map((label, index) => ({ value: index + 1, label }));
  const metric = { areaId: 1, subAreaId: null, helpText: null, direction: 'higher' as const, unit: null, labels: [], archived: false, startsOn: '2026-01-01' };
  return {
    areas: [{ id: 1, name: words.area, icon: '🏃', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at, diaryId: 1, tags: [words.tag] }],
    metrics: [
      { ...metric, id: 6, name: words.happiness, type: 'rating', frequency: 'month', minValue: 1, maxValue: 5, labels, position: 0 },
      { ...metric, id: 7, name: words.sleep, type: 'duration', frequency: 'day', minValue: null, maxValue: null, unit: 'hours', position: 1 },
      { ...metric, id: 8, name: words.energy, type: 'rating', frequency: 'week', minValue: 1, maxValue: 5, labels, position: 2 },
      { ...metric, id: 9, name: words.walked, type: 'boolean', frequency: 'day', minValue: null, maxValue: null, position: 3 },
    ],
    values: [
      { metricId: 6, period: '2026-04', value: 4, text: null, notApplicable: false },
      { metricId: 8, period: '2026-05-04', value: 3, text: null, notApplicable: false },
      { metricId: 7, period: '2026-05-14', value: 7.5, text: null, notApplicable: false },
      { metricId: 9, period: '2026-05-13', value: 1, text: null, notApplicable: false },
    ],
    entryLinks: [
      { id: 1, entryId: 2, metricId: 6, period: '2026-05' },
      { id: 2, entryId: 5, metricId: 8, period: '2026-05-04' },
    ],
  };
}

const SHOTS: Record<string, Shot> = {
  'life-tracking-check-in': async (page, language) => {
    await openDemo(page, language, '/life/check-in', { config: { lifeTracking: true }, life: life(language) });
    const sections = page.locator('.life-checkin-sections > section');
    await expect(sections).toHaveCount(4);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-check-in', [page.locator('.life-page > .page-header'), sections.nth(0), sections.nth(1), sections.nth(2), sections.nth(3)], { padding: 12 });
  },
  'life-tracking-notes': async (page, language) => {
    await openDemo(page, language, '/life/1', { config: { lifeTracking: true }, life: life(language) });
    const notes = page.locator('.life-section').filter({ has: page.locator('.life-note-list') });
    const entries = page.locator('.life-section').filter({ has: page.locator('.life-entry-list') });
    await expect(notes.locator('.life-note')).toHaveCount(2);
    await expect(entries.locator('.life-entry')).toHaveCount(3);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-notes', [notes, entries], { padding: 12 });
  },
};

describeShots(SHOTS);
