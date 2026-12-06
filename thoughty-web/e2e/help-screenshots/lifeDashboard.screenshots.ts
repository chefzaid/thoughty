import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking slice 13 (`npm run help:screenshots`): the wheel of life comparing this
 * year with last year, and a dashboard of scores, a net worth and the latest books, on the demo's day (14 May 2026).
 */

const WORDS = {
  en: { life: 'Life', work: 'Work', health: 'Health', friends: 'Friends', assets: 'Assets', worth: 'Net worth', books: 'Books', overview: 'Overview' },
  fr: { life: 'Vie', work: 'Travail', health: 'Santé', friends: 'Amis', assets: 'Patrimoine', worth: 'Patrimoine net', books: 'Livres', overview: 'Vue d’ensemble' },
  es: { life: 'Vida', work: 'Trabajo', health: 'Salud', friends: 'Amigos', assets: 'Patrimonio', worth: 'Patrimonio neto', books: 'Libros', overview: 'Resumen' },
} as const;
const TITLES = {
  en: ['Middlemarch', 'The Hobbit', 'Dune'],
  fr: ['Middlemarch', 'Le Hobbit', 'Dune'],
  es: ['Middlemarch', 'El hobbit', 'Dune'],
} as const;
const at = '2026-01-05T09:00:00.000Z';
const MONTHS = ['2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05'];

/** Four areas with a rating each, month by month for a year, Assets with a yearly net worth, and a Books log; one dashboard. */
function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  const area = (id: number, name: string, icon: string, color: string) => ({ id, name, icon, color, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  const rating = { subAreaId: null, helpText: null, type: 'rating' as const, frequency: 'month' as const, direction: 'higher' as const, minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 };
  const series = (metricId: number, scores: number[]) => MONTHS.map((period, index) => ({ metricId, period, value: scores[index]!, text: null, notApplicable: false }));
  const widget = (id: number, kind: 'scores' | 'wheel' | 'latest' | 'log', extra: Record<string, unknown>) =>
    ({ id, dashboardId: 1, kind, metricId: null, logId: null, chart: null, span: null, position: id - 1, ...extra });
  return {
    areas: [area(1, words.life, '🌱', '#2A9D8F'), area(2, words.work, '💼', '#E76F51'), area(3, words.health, '🩺', '#3A86FF'), area(4, words.friends, '🫂', '#F4A261'), area(5, words.assets, '🏦', '#6D597A')],
    metrics: [
      { ...rating, id: 1, areaId: 1, name: words.life },
      { ...rating, id: 2, areaId: 2, name: words.work },
      { ...rating, id: 3, areaId: 3, name: words.health },
      { ...rating, id: 4, areaId: 4, name: words.friends },
      { ...rating, id: 5, areaId: 5, name: words.worth, type: 'number', frequency: 'year', minValue: null, maxValue: null, unit: '€' },
    ],
    values: [
      ...series(1, [3, 4, 4, 3, 3, 4, 4, 4, 4, 5, 4, 4]),
      ...series(2, [2, 2, 3, 3, 2, 3, 3, 4, 4, 4, 4, 5]),
      ...series(3, [3, 3, 2, 2, 3, 3, 3, 4, 4, 3, 4, 4]),
      ...series(4, [4, 5, 4, 4, 4, 3, 4, 4, 3, 4, 4, 4]),
      { metricId: 5, period: '2025', value: 84200, text: null, notApplicable: false },
      { metricId: 5, period: '2026', value: 91750, text: null, notApplicable: false },
    ],
    logs: [{ id: 6, areaId: 1, name: words.books, icon: '📚', position: 0, archived: false }],
    logFields: [],
    logItems: TITLES[language].map((title, index) => ({
      id: 160 + index, logId: 6, title, status: 'done' as const, occurredOn: `2026-0${index + 2}-1${index}`, endedOn: null, createdAt: at, updatedAt: at, values: [],
    })),
    dashboards: [{
      id: 1,
      name: words.overview,
      position: 0,
      widgets: [
        widget(1, 'scores', { chart: 'line', span: 'month' }),
        widget(2, 'wheel', { span: 'year' }),
        widget(3, 'latest', { metricId: 5 }),
        widget(4, 'log', { logId: 6 }),
      ],
    }],
  };
}

const SHOTS: Record<string, Shot> = {
  'life-scores-wheel': async (page, language) => {
    await openDemo(page, language, '/life/scores', { config: { lifeTracking: true }, life: life(language) });
    const wheel = page.locator('.life-section').filter({ has: page.locator('.life-wheel') });
    await expect(wheel.locator('polygon.life-wheel-ring')).toHaveCount(2);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-scores-wheel', [wheel], { padding: 12 });
  },
  'life-dashboard-overview': async (page, language) => {
    await openDemo(page, language, '/life/dashboard', { config: { lifeTracking: true }, life: life(language) });
    const grid = page.locator('.life-dashboard-grid');
    await expect(grid.locator('.life-widget')).toHaveCount(4);
    await expect(grid.locator('.life-widget-figure')).toBeVisible();
    await expect(grid.locator('.life-widget-items li')).toHaveCount(3);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-dashboard-overview', [grid], { padding: 12 });
  },
};

describeShots(SHOTS);
