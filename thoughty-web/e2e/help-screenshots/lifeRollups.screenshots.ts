import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking slice 10 (`npm run help:screenshots`): a daily metric rolled up into
 * its months, and a yearly Finances expense fed by the Trips log of Travels, on the demo's day (14 May 2026).
 */

const WORDS = {
  en: { health: 'Health', finances: 'Finances', travels: 'Travels', steps: 'Steps', rolled: 'Steps: sum by month', spent: 'Travels', log: 'Trips', cost: 'Expenses' },
  fr: { health: 'Santé', finances: 'Finances', travels: 'Voyages', steps: 'Pas', rolled: 'Pas : somme par mois', spent: 'Voyages', log: 'Séjours', cost: 'Dépenses' },
  es: { health: 'Salud', finances: 'Finanzas', travels: 'Viajes', steps: 'Pasos', rolled: 'Pasos: suma por mes', spent: 'Viajes', log: 'Escapadas', cost: 'Gastos' },
} as const;

const at = '2026-01-05T09:00:00.000Z';
/** The trips' days and expenses: two in 2025, one in 2026 so far, and one planned (left out). */
const TRIPS: readonly [day: string, cost: number, status: 'done' | 'planned'][] = [
  ['2025-04-18', 640, 'done'], ['2025-09-02', 1380, 'done'], ['2026-03-12', 420, 'done'], ['2026-07-01', 900, 'planned'],
];

/** Each day's steps from January to the day before the demo's, a slow rise with a weekly rhythm. */
function stepValues() {
  const values: { metricId: number; period: string; value: number; text: null; notApplicable: boolean }[] = [];
  for (let day = new Date('2026-01-01T12:00:00Z'); day < new Date('2026-05-14T00:00:00Z'); day.setUTCDate(day.getUTCDate() + 1)) {
    const index = values.length;
    const period = day.toISOString().slice(0, 10);
    values.push({ metricId: 1, period, value: 6000 + index * 12 + ((index * 1373) % 2500) + (day.getUTCDay() === 0 ? 3000 : 0), text: null, notApplicable: false });
  }
  return values;
}

/** Health with its daily Steps rolled up by their sum; Finances with the year's Travels fed by the Trips log of Travels. */
function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  const money = language === 'en' ? '$' : '€';
  const areaOf = (id: number, name: string, icon: string, color: string) => ({ id, name, icon, color, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  return {
    areas: [areaOf(1, words.health, '🩺', '#2A9D8F'), areaOf(2, words.finances, '💶', '#E9C46A'), areaOf(3, words.travels, '✈️', '#3A86FF')],
    metrics: [
      {
        id: 1, areaId: 1, subAreaId: null, name: words.steps, helpText: null, type: 'number', frequency: 'day', direction: 'higher',
        minValue: 0, maxValue: null, unit: null, labels: [], position: 0, archived: false, rollup: 'sum', startsOn: '2026-01-01',
      },
      {
        id: 2, areaId: 2, subAreaId: null, name: words.spent, helpText: null, type: 'log', frequency: 'year', direction: 'neutral',
        minValue: null, maxValue: null, unit: money, labels: [], position: 0, archived: false, checkIn: false, logId: 4, logFieldId: 34, startsOn: '2024-01-01',
      },
    ],
    values: [...stepValues(), { metricId: 2, period: '2024', value: 1150, text: null, notApplicable: false }],
    logs: [{ id: 4, areaId: 3, name: words.log, icon: '🧳', position: 0, archived: false }],
    logFields: [{ id: 34, logId: 4, name: words.cost, type: 'money', minValue: 0, maxValue: null, unit: money, labels: [], position: 0 }],
    logItems: TRIPS.map(([occurredOn, cost, status], index) => ({
      id: 120 + index, logId: 4, title: `${words.log} ${index + 1}`, status, occurredOn, endedOn: null, createdAt: at, updatedAt: at,
      values: [{ fieldId: 34, value: cost, text: null, date: null }],
    })),
  };
}

const SHOTS: Record<string, Shot> = {
  'life-tracking-rollup': async (page, language) => {
    await openDemo(page, language, '/life/1', { config: { lifeTracking: true }, life: life(language) });
    const block = page.locator('.life-grid-block').filter({ has: page.getByRole('table', { name: WORDS[language].rolled }) });
    await expect(block.locator('td.life-grid-counted')).toHaveCount(12);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-rollup', [block], { padding: 12 });
  },
  'life-tracking-log-metric': async (page, language) => {
    await openDemo(page, language, '/life/2', { config: { lifeTracking: true }, life: life(language) });
    const block = page.locator('.life-grid-block').last();
    await expect(block.locator('td.life-grid-counted')).toHaveCount(2);
    await expect(block.getByText(`${WORDS[language].travels} › ${WORDS[language].log}`, { exact: false })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-log-metric', [block], { padding: 12 });
  },
};

describeShots(SHOTS);
