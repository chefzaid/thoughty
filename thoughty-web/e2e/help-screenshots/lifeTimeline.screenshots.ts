import type { MockLifeOptions } from '../support/mockApp.routes.life';
import type { MockLifeEra } from '../support/mockApp.routes.life-eras';
import type { MockEntry } from '../support/mockApp.shared';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking slice 14 (`npm run help:screenshots`): the life timeline over a year,
 * with a job and a relationship as state spans, life events good and hard, trips and the life score; and an entry being
 * marked as a life event, on the demo's day (14 May 2026).
 */

const WORDS = {
  en: { work: 'Work', socials: 'Socials', trips: 'Trips', job: 'At Northwind', employed: 'Employed', partner: 'With Sam', together: 'In a relationship', titles: ['New job at Northwind', 'Sam moved in', 'A sprained ankle', 'First week of holidays'], places: ['Lisbon', 'Edinburgh'] },
  fr: { work: 'Travail', socials: 'Relations', trips: 'Voyages', job: 'Chez Northwind', employed: 'En poste', partner: 'Avec Sam', together: 'En couple', titles: ['Nouveau poste chez Northwind', 'Sam s’est installé', 'Une entorse à la cheville', 'Première semaine de vacances'], places: ['Lisbonne', 'Édimbourg'] },
  es: { work: 'Trabajo', socials: 'Relaciones', trips: 'Viajes', job: 'En Northwind', employed: 'Con empleo', partner: 'Con Sam', together: 'En pareja', titles: ['Nuevo trabajo en Northwind', 'Sam se mudó conmigo', 'Un esguince de tobillo', 'Primera semana de vacaciones'], places: ['Lisboa', 'Edimburgo'] },
} as const;
const at = '2025-01-05T09:00:00.000Z';
const DAYS = ['2025-02-03', '2025-04-12', '2025-07-21', '2025-08-04'];
const IMPACTS = [2, 1, -1, 1] as const;

function entries(language: DemoLanguage): MockEntry[] {
  return WORDS[language].titles.map((title, index) => ({ id: 300 + index, date: DAYS[index]!, index: 1, title, content: title, tags: [], visibility: 'private', diaryId: 1 }));
}

function eras(language: DemoLanguage): MockLifeEra[] {
  const words = WORDS[language];
  const era = (id: number, name: string, startDate: string, areaId: number, state: string, color: string, emoji: string): MockLifeEra => ({
    id, name, startDate, endDate: null, color, emoji, note: null, areaId, state, rating: null, createdAt: at, updatedAt: at,
  });
  return [era(1, words.job, '2025-02-03', 1, words.employed, '#264653', '💼'), era(2, words.partner, '2025-04-12', 2, words.together, '#E76F51', '💞')];
}

/** Work and Socials with a monthly rating each through 2025, a Trips log, and four of the year's entries marked as life events. */
function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  const area = (id: number, name: string, icon: string, color: string) => ({ id, name, icon, color, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  const rating = { subAreaId: null, helpText: null, type: 'rating' as const, frequency: 'month' as const, direction: 'higher' as const, minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 };
  const months = Array.from({ length: 12 }, (_, index) => `2025-${String(index + 1).padStart(2, '0')}`);
  const series = (metricId: number, scores: number[]) => months.map((period, index) => ({ metricId, period, value: scores[index]!, text: null, notApplicable: false }));
  return {
    areas: [area(1, words.work, '💼', '#264653'), area(2, words.socials, '🫂', '#E76F51')],
    metrics: [{ ...rating, id: 1, areaId: 1, name: words.work }, { ...rating, id: 2, areaId: 2, name: words.socials }],
    values: [...series(1, [2, 3, 3, 4, 4, 4, 3, 4, 4, 5, 4, 4]), ...series(2, [3, 3, 3, 4, 5, 5, 4, 5, 4, 4, 5, 5])],
    logs: [{ id: 6, areaId: 2, name: words.trips, icon: '✈️', position: 0, archived: false }],
    logFields: [],
    logItems: words.places.map((title, index) => ({
      id: 170 + index, logId: 6, title, status: 'done' as const, occurredOn: ['2025-05-30', '2025-10-17'][index]!, endedOn: ['2025-06-04', '2025-10-20'][index]!, createdAt: at, updatedAt: at, values: [],
    })),
    events: DAYS.map((_, index) => ({ id: index + 1, entryId: 300 + index, areaId: index === 2 ? null : (index === 0 ? 1 : 2), impact: IMPACTS[index]! })),
  };
}

const options = (language: DemoLanguage) => ({ config: { lifeTracking: true }, initialEntries: entries(language), lifeEras: eras(language), life: life(language) });

const SHOTS: Record<string, Shot> = {
  'life-timeline-year': async (page, language) => {
    await openDemo(page, language, '/life/timeline', options(language));
    const drawing = page.locator('.life-timeline');
    // The whole life, then its decade, then the year 2025
    await drawing.locator('.life-timeline-tick', { hasText: /^2025$/ }).click();
    await drawing.locator('.life-timeline-tick', { hasText: /^2025$/ }).click();
    await expect(drawing.locator('.life-timeline-event')).toHaveCount(4);
    await expect(drawing.locator('.life-timeline-band')).toHaveCount(2);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-timeline-year', [page.locator('.life-section').first()], { padding: 12 });
  },
  'life-event-mark': async (page, language) => {
    await openDemo(page, language, '/journal?diary=all', { ...options(language), life: { ...life(language), events: [] } });
    const card = page.locator('#entry-301');
    await card.getByRole('button', { name: label(language, 'moreActions') }).click();
    await page.getByRole('menuitem', { name: label(language, 'lifeEventMarkAction') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'lifeEventMarkTitle') });
    await dialog.getByLabel(label(language, 'lifeEventArea')).selectOption({ index: 2 });
    await dialog.getByRole('radio', { name: label(language, 'lifeEventImpact_2') }).check();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-event-mark', dialog, { padding: 16 });
  },
};

describeShots(SHOTS);
