import type { Page } from '@playwright/test';

import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking (`npm run help:screenshots`): three areas of life, and the grid of a
 * monthly rating over three years, with empty months, one not applicable and the scale's labels.
 */

const WORDS = {
  en: {
    areas: [['Health', 'Body, sleep and mind'], ['Work', 'Jobs, projects and what I learn'], ['Friends', 'The people I see and call']],
    sleep: 'Sleep', happiness: 'Happiness', help: '5 is a month I would live again, 1 one I would rather forget.', weight: 'Weight',
    labels: ['Abysmal', 'Hard', 'Fine', 'Good', 'Excellent'],
  },
  fr: {
    areas: [['Santé', 'Corps, sommeil et moral'], ['Travail', 'Emplois, projets et ce que j’apprends'], ['Amis', 'Les gens que je vois et que j’appelle']],
    sleep: 'Sommeil', happiness: 'Bonheur', help: '5 pour un mois que je revivrais, 1 pour un mois que je préfère oublier.', weight: 'Poids',
    labels: ['Abominable', 'Difficile', 'Correct', 'Bon', 'Excellent'],
  },
  es: {
    areas: [['Salud', 'Cuerpo, sueño y ánimo'], ['Trabajo', 'Empleos, proyectos y lo que aprendo'], ['Amigos', 'La gente que veo y llamo']],
    sleep: 'Sueño', happiness: 'Felicidad', help: '5 es un mes que volvería a vivir, 1 uno que prefiero olvidar.', weight: 'Peso',
    labels: ['Pésimo', 'Difícil', 'Normal', 'Bueno', 'Excelente'],
  },
} as const;

const ICONS = ['🏃', '💼', '🤝'];
const COLORS = ['#2A9D8F', '#E9C46A', '#E76F51'];
const at = '2024-01-05T09:00:00.000Z';

/** Happiness from January 2024 to April 2026, with a few months left empty and August 2025 not applicable. */
const SCORES: Record<string, number | 'n/a'> = {
  '2024-01': 3, '2024-02': 3, '2024-03': 4, '2024-04': 4, '2024-05': 5, '2024-06': 4, '2024-07': 5, '2024-09': 3, '2024-10': 2, '2024-11': 3, '2024-12': 4,
  '2025-01': 3, '2025-02': 2, '2025-03': 3, '2025-05': 4, '2025-06': 4, '2025-07': 5, '2025-08': 'n/a', '2025-09': 4, '2025-10': 4, '2025-12': 5,
  '2026-01': 4, '2026-02': 3, '2026-03': 4, '2026-04': 5,
};

function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  return {
    areas: words.areas.map(([name, description], index) => ({
      id: index + 1, name, icon: ICONS[index] ?? null, color: COLORS[index] ?? null, description, position: index, archived: false, createdAt: at, updatedAt: at,
    })),
    subAreas: [{ id: 1, areaId: 1, name: words.sleep, position: 0 }],
    metrics: [
      {
        id: 1, areaId: 1, subAreaId: null, name: words.happiness, helpText: words.help, type: 'rating', frequency: 'month', direction: 'higher',
        minValue: 1, maxValue: 5, unit: null, labels: words.labels.map((text, index) => ({ value: index + 1, label: text })), position: 0, archived: false,
      },
      {
        id: 2, areaId: 1, subAreaId: null, name: words.weight, helpText: null, type: 'number', frequency: 'year', direction: 'lower',
        minValue: 0, maxValue: null, unit: 'kg', labels: [], position: 1, archived: false,
      },
      {
        id: 3, areaId: 2, subAreaId: null, name: words.happiness, helpText: null, type: 'rating', frequency: 'month', direction: 'higher',
        minValue: 1, maxValue: 5, unit: null, labels: [], position: 0, archived: false,
      },
    ],
    values: [
      ...Object.entries(SCORES).map(([period, score]) => ({ metricId: 1, period, value: score === 'n/a' ? null : score, notApplicable: score === 'n/a' })),
      { metricId: 2, period: '2025', value: 72.5, notApplicable: false },
      { metricId: 2, period: '2026', value: 70, notApplicable: false },
    ],
  };
}

const openLife = (page: Page, language: DemoLanguage, path: string) =>
  openDemo(page, language, path, { config: { lifeTracking: true }, life: life(language) });

const SHOTS: Record<string, Shot> = {
  'life-tracking-areas': async (page, language) => {
    await openLife(page, language, '/life');
    const areas = page.locator('section[aria-labelledby="life-areas-title"]');
    await expect(areas.getByText(WORDS[language].areas[2][0])).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-areas', areas, { padding: 12 });
  },
  'life-tracking-grid': async (page, language) => {
    await openLife(page, language, '/life/1');
    const block = page.locator('.life-grid-block').first();
    await expect(block.getByRole('table')).toBeVisible();
    const notApplicable = label(language, 'lifeNotApplicableShort');
    await expect.poll(() => block.locator('input').evaluateAll((inputs, word) => inputs.some((input) => (input as HTMLInputElement).value === word), notApplicable)).toBe(true);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-grid', block, { padding: 12 });
  },
};

describeShots(SHOTS);
