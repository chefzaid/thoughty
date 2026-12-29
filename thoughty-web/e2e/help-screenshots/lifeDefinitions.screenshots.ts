import type { Page } from '@playwright/test';

import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking's scales, dates and redefined metrics (ADR 0029, slice 4): the
 * Scales section with two shared scales; a metric's dates following a life era; and the grid of a Happiness rated out
 * of 5 since March 2026 that shows, greyed, the months rated out of 10 before it.
 */

const WORDS = {
  en: {
    area: 'Life', job: 'Work',
    quality: ['Quality', ['Abysmal', 'Bad', 'Average', 'Good', 'Excellent']], stress: ['Stress', ['Relaxed', 'Calm', 'Busy', 'Tense', 'Stressful']],
    happiness: 'Happiness', commute: 'Commute', era: 'Lisbon years',
  },
  fr: {
    area: 'Vie', job: 'Travail',
    quality: ['Qualité', ['Exécrable', 'Mauvais', 'Moyen', 'Bon', 'Excellent']], stress: ['Stress', ['Détendu', 'Calme', 'Chargé', 'Tendu', 'Stressant']],
    happiness: 'Bonheur', commute: 'Trajet', era: 'Les années Lisbonne',
  },
  es: {
    area: 'Vida', job: 'Trabajo',
    quality: ['Calidad', ['Pésimo', 'Malo', 'Normal', 'Bueno', 'Excelente']], stress: ['Estrés', ['Relajado', 'Tranquilo', 'Ajetreado', 'Tenso', 'Estresante']],
    happiness: 'Felicidad', commute: 'Trayecto', era: 'Los años en Lisboa',
  },
} as const;

const at = '2024-01-05T09:00:00.000Z';
const words = (list: readonly string[]) => list.map((text, index) => ({ value: index + 1, label: text }));

/** Happiness out of 10 each month of 2025 and until February 2026 (a few left empty), then out of 5 since March. */
const OLD_SCORES: Record<string, number> = {
  '2025-01': 6, '2025-02': 5, '2025-03': 7, '2025-05': 8, '2025-06': 7, '2025-07': 9, '2025-08': 8, '2025-09': 6, '2025-10': 7,
  '2025-12': 8, '2026-01': 7, '2026-02': 6,
};
const NEW_SCORES: Record<string, number> = { '2026-03': 4, '2026-04': 3 };

function life(language: DemoLanguage): MockLifeOptions {
  const text = WORDS[language];
  const rating = { subAreaId: null, helpText: null, type: 'rating' as const, frequency: 'month' as const, direction: 'higher' as const, unit: null };
  return {
    areas: [text.area, text.job].map((name, index) => ({
      id: index + 1, name, icon: ['🌱', '💼'][index] ?? null, color: ['#2A9D8F', '#E9C46A'][index] ?? null, description: null, position: index,
      archived: false, createdAt: at, updatedAt: at,
    })),
    scales: [
      { id: 1, name: text.quality[0], minValue: 1, maxValue: 5, labels: words(text.quality[1]) },
      { id: 2, name: text.stress[0], minValue: 1, maxValue: 5, labels: words(text.stress[1]) },
    ],
    metrics: [
      { ...rating, id: 1, areaId: 1, name: text.happiness, minValue: 1, maxValue: 10, labels: [], position: 0, archived: true, endsOn: '2026-02-28' },
      { ...rating, id: 2, areaId: 1, name: text.happiness, minValue: 1, maxValue: 5, labels: words(text.quality[1]), scaleId: 1, startsOn: '2026-03-01', replacesMetricId: 1, position: 0, archived: false },
      { ...rating, id: 3, areaId: 2, name: text.stress[0], minValue: 1, maxValue: 5, labels: words(text.stress[1]), scaleId: 2, position: 0, archived: false },
      {
        id: 4, areaId: 2, subAreaId: null, name: text.commute, helpText: null, type: 'duration', frequency: 'month', direction: 'lower', minValue: 0, maxValue: null,
        unit: 'hours', labels: [], eraId: 9, startsOn: '2023-09-01', endsOn: null, position: 1, archived: false,
      },
    ],
    values: [
      ...Object.entries(OLD_SCORES).map(([period, value]) => ({ metricId: 1, period, value, text: null, notApplicable: false })),
      ...Object.entries(NEW_SCORES).map(([period, value]) => ({ metricId: 2, period, value, text: null, notApplicable: false })),
    ],
  };
}

const openLife = (page: Page, language: DemoLanguage, path: string) => openDemo(page, language, path, {
  config: { lifeTracking: true },
  life: life(language),
  lifeEras: [{ id: 9, name: WORDS[language].era, startDate: '2023-09-01', endDate: null, color: '#E76F51', emoji: '🌊', note: null, areaId: null, state: null, rating: null, createdAt: at, updatedAt: at }],
});

const SHOTS: Record<string, Shot> = {
  'life-tracking-scales': async (page, language) => {
    await openLife(page, language, '/life');
    const scales = page.locator('section[aria-labelledby="life-scales-title"]');
    await expect(scales.getByText(WORDS[language].stress[0], { exact: true })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-scales', scales, { padding: 12 });
  },
  'life-tracking-dates': async (page, language) => {
    await openLife(page, language, '/life/2');
    const metrics = page.locator('section[aria-labelledby="life-metrics-title"]');
    await metrics.getByRole('button', { name: label(language, 'lifeEditNamed').replace('{name}', WORDS[language].commute) }).click();
    const dates = metrics.locator('form.life-form .life-dates');
    await expect(dates.getByRole('combobox')).toHaveValue('9');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-dates', dates, { padding: 12 });
  },
  'life-tracking-redefined': async (page, language) => {
    await openLife(page, language, '/life/1');
    const block = page.locator('.life-grid-block').filter({ has: page.getByRole('table', { name: WORDS[language].happiness, exact: true }) });
    await expect(block.locator('td.life-grid-earlier')).toHaveCount(Object.keys(OLD_SCORES).length);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-redefined', block, { padding: 12 });
  },
};

describeShots(SHOTS);
