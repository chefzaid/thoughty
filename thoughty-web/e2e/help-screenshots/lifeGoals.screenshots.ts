import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking slice 12 (`npm run help:screenshots`): two goals with their progress
 * and a word on the pace, and a habit with its streak beside the week program, on the demo's day (14 May 2026).
 */

const WORDS = {
  en: { life: 'Life', health: 'Health', happiness: 'Happiness', books: 'Books', read: 'Read more', lifting: 'Lifting days', runs: 'Ran', stretched: 'Stretched' },
  fr: { life: 'Vie', health: 'Santé', happiness: 'Bonheur', books: 'Livres', read: 'Lire plus', lifting: 'Jours de musculation', runs: 'Course', stretched: 'Étirements' },
  es: { life: 'Vida', health: 'Salud', happiness: 'Felicidad', books: 'Libros', read: 'Leer más', lifting: 'Días de pesas', runs: 'Carrera', stretched: 'Estiramientos' },
} as const;
const at = '2026-01-05T09:00:00.000Z';
/** The days up to the demo's, Stretched checked off on the last five. */
const STRETCHED = ['2026-05-08', '2026-05-10', '2026-05-11', '2026-05-12', '2026-05-13', '2026-05-14'];

/** Life with Happiness (aiming for 4) and six books read this year; Health with lifting days and runs planned, and a daily habit. */
function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  const areaOf = (id: number, name: string, icon: string, color: string) => ({ id, name, icon, color, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  const base = { subAreaId: null, helpText: null, direction: 'higher' as const, unit: null, labels: [], archived: false };
  const yes = (metricId: number, period: string) => ({ metricId, period, value: 1, text: null, notApplicable: false });
  return {
    areas: [areaOf(1, words.life, '🌱', '#2A9D8F'), areaOf(2, words.health, '🩺', '#3A86FF')],
    metrics: [
      { ...base, id: 1, areaId: 1, name: words.happiness, type: 'rating', frequency: 'month', minValue: 1, maxValue: 5, target: 4, position: 0 },
      { ...base, id: 2, areaId: 2, name: words.lifting, type: 'number', frequency: 'month', minValue: 0, maxValue: 31, plannedDays: [1, 3, 5], position: 0 },
      { ...base, id: 3, areaId: 2, name: words.runs, type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, plannedDays: [2, 6], position: 1 },
      { ...base, id: 4, areaId: 2, name: words.stretched, type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, habit: true, position: 2 },
    ],
    values: [
      ...[4, 5, 4, 4].map((value, index) => ({ metricId: 1, period: `2026-0${index + 1}`, value, text: null, notApplicable: false })),
      ...[11, 12, 13, 12].map((value, index) => ({ metricId: 2, period: `2026-0${index + 1}`, value, text: null, notApplicable: false })),
      yes(3, '2026-05-12'), yes(3, '2026-05-09'),
      ...STRETCHED.map((day) => yes(4, day)),
    ],
    logs: [{ id: 5, areaId: 1, name: words.books, icon: '📚', position: 0, archived: false }],
    logFields: [],
    logItems: Array.from({ length: 6 }, (_, index) => ({
      id: 140 + index, logId: 5, title: `${words.books} ${index + 1}`, status: 'done' as const, occurredOn: `2026-0${(index % 4) + 1}-1${index}`, endedOn: null,
      createdAt: at, updatedAt: at, values: [],
    })),
    goals: [
      { id: 1, name: null, metricId: 1, logId: null, logFieldId: null, measure: 'average', comparison: 'at_least', target: 4, span: 'year', startsOn: null, endsOn: null },
      { id: 2, name: words.read, metricId: null, logId: 5, logFieldId: null, measure: 'count', comparison: 'at_least', target: 20, span: 'year', startsOn: null, endsOn: null },
    ],
  };
}

const SHOTS: Record<string, Shot> = {
  'life-goals-progress': async (page, language) => {
    await openDemo(page, language, '/life/goals', { config: { lifeTracking: true }, life: life(language) });
    const goals = page.locator('section[aria-labelledby="life-goals-title"]');
    await expect(goals.getByRole('progressbar')).toHaveCount(2);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-goals-progress', [goals], { padding: 12 });
  },
  'life-goals-habits': async (page, language) => {
    await openDemo(page, language, '/life/goals', { config: { lifeTracking: true }, life: life(language) });
    const habits = page.locator('section[aria-labelledby="life-habits-title"]');
    const program = page.locator('section[aria-labelledby="life-program-title"] table').first();
    await expect(habits.getByRole('button', { pressed: true })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-goals-habits', [habits, program], { padding: 12 });
  },
};

describeShots(SHOTS);
