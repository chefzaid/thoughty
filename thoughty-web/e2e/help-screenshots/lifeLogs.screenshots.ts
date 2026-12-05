import type { Page } from '@playwright/test';

import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking's logs (slice 6, `npm run help:screenshots`): a Trips log as a table,
 * with its trips, a wish and a planned one; and the same log counted by month and year.
 */

const WORDS = {
  en: { area: 'Travels', log: 'Trips', country: 'Country', region: 'Region', company: 'With', cost: 'Expenses', rating: 'Rating',
    regions: ['Europe', 'Africa', 'Americas', 'Asia'], companies: ['Solo', 'Partner', 'Friends', 'Family'],
    countries: ['Portugal', 'Morocco', 'Italy', 'Canada', 'Greece', 'Japan'], wish: 'Japan in cherry blossom season', planned: 'Lake Como' },
  fr: { area: 'Voyages', log: 'Séjours', country: 'Pays', region: 'Région', company: 'Avec', cost: 'Dépenses', rating: 'Note',
    regions: ['Europe', 'Afrique', 'Amériques', 'Asie'], companies: ['Seul', 'En couple', 'Entre amis', 'En famille'],
    countries: ['Portugal', 'Maroc', 'Italie', 'Canada', 'Grèce', 'Japon'], wish: 'Le Japon à la saison des cerisiers', planned: 'Lac de Côme' },
  es: { area: 'Viajes', log: 'Escapadas', country: 'País', region: 'Región', company: 'Con quién', cost: 'Gastos', rating: 'Valoración',
    regions: ['Europa', 'África', 'América', 'Asia'], companies: ['Solo', 'En pareja', 'Con amigos', 'En familia'],
    countries: ['Portugal', 'Marruecos', 'Italia', 'Canadá', 'Grecia', 'Japón'], wish: 'Japón en la época de los cerezos', planned: 'Lago de Como' },
} as const;

const at = '2024-01-05T09:00:00.000Z';
/** Trips: title, country, region, company, cost, rating, first and last day. */
const TRIPS: [string, number, number, number, number, number, string, string][] = [
  ['Lisbon', 0, 1, 2, 640, 5, '2024-05-10', '2024-05-14'],
  ['Marrakesh', 1, 2, 3, 820, 4, '2024-10-19', '2024-10-26'],
  ['Florence', 2, 1, 2, 950, 5, '2025-04-03', '2025-04-08'],
  ['Montreal', 3, 3, 4, 1600, 4, '2025-08-12', '2025-08-24'],
  ['Naxos', 4, 1, 3, 1100, 5, '2025-09-01', '2025-09-08'],
  ['Porto', 0, 1, 1, 380, 3, '2026-02-20', '2026-02-23'],
];

function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  const options = (labels: readonly string[]) => labels.map((option, index) => ({ value: index + 1, label: option }));
  const value = (fieldId: number, fields: { value?: number; text?: string }) => ({ fieldId, value: fields.value ?? null, text: fields.text ?? null, date: null });
  return {
    areas: [{ id: 1, name: words.area, icon: '✈️', color: '#3A86FF', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    logs: [{ id: 4, areaId: 1, name: words.log, icon: '🧳', position: 0, archived: false }],
    logFields: [
      { id: 31, logId: 4, name: words.country, type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0 },
      { id: 32, logId: 4, name: words.region, type: 'choice', minValue: null, maxValue: null, unit: null, labels: options(words.regions), position: 1 },
      { id: 33, logId: 4, name: words.company, type: 'choice', minValue: null, maxValue: null, unit: null, labels: options(words.companies), position: 2 },
      { id: 34, logId: 4, name: words.cost, type: 'money', minValue: 0, maxValue: null, unit: language === 'en' ? '$' : '€', labels: [], position: 3 },
      { id: 35, logId: 4, name: words.rating, type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [], position: 4 },
    ],
    logItems: [
      ...TRIPS.map(([title, country, region, company, cost, rating, occurredOn, endedOn], index) => ({
        id: 120 + index, logId: 4, title, status: 'done' as const, occurredOn, endedOn, createdAt: at, updatedAt: at,
        values: [value(31, { text: words.countries[country] }), value(32, { value: region }), value(33, { value: company }), value(34, { value: cost }), value(35, { value: rating })],
      })),
      { id: 130, logId: 4, title: words.planned, status: 'planned', occurredOn: '2026-06-12', endedOn: '2026-06-19', createdAt: at, updatedAt: at, values: [value(31, { text: words.countries[2] }), value(32, { value: 1 }), value(33, { value: 2 })] },
      { id: 131, logId: 4, title: words.wish, status: 'wishlist', occurredOn: null, endedOn: null, createdAt: at, updatedAt: at, values: [value(31, { text: words.countries[5] }), value(32, { value: 4 })] },
    ],
  };
}

const openLogs = async (page: Page, language: DemoLanguage) => {
  await openDemo(page, language, '/life/1', { config: { lifeTracking: true }, life: life(language) });
  const panel = page.locator('.life-log-panel');
  await expect(panel.getByRole('table')).toBeVisible();
  return panel;
};

const SHOTS: Record<string, Shot> = {
  'life-tracking-logs': async (page, language) => {
    const panel = await openLogs(page, language);
    await expect(panel.getByRole('row')).toHaveCount(9);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-logs', [panel.locator('.life-section-header'), panel.locator('.life-log-toolbar'), panel.getByRole('table')], { padding: 12 });
  },
  'life-tracking-log-matrix': async (page, language) => {
    const panel = await openLogs(page, language);
    await panel.getByRole('button', { name: label(language, 'lifeLogViewMatrix') }).click();
    const matrix = panel.locator('.life-log-matrix');
    await expect(matrix.getByRole('rowheader')).toHaveCount(5);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-log-matrix', [panel.locator('.life-log-measure'), matrix, panel.locator('.life-grid-block > p.life-muted')], { padding: 12 });
  },
};

describeShots(SHOTS);
