import type { Page } from '@playwright/test';

import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking (`npm run help:screenshots`): the first step of the setup a writer
 * with nothing set up sees, with the templates; a template's metrics with one of the writer's own added; three areas
 * of life; the grid of a monthly rating over three years, with empty months, one not applicable and the scale's
 * labels, coloured; the daily grid of May with hours slept and a yes or no; the area's scores and the chart of
 * its Happiness (slice 5); and the form of a choice metric with its options.
 * The templates are the API's own (the mock reads its templates document).
 */

const WORDS = {
  en: {
    areas: [['Health', 'Body, sleep and mind'], ['Work', 'Jobs, projects and what I learn'], ['Friends', 'The people I see and call']],
    own: 'Gratitude', template: 'Life basics',
    sleep: 'Sleep', happiness: 'Happiness', help: '5 is a month I would live again, 1 one I would rather forget.', weight: 'Weight',
    labels: ['Abysmal', 'Hard', 'Fine', 'Good', 'Excellent'],
    hoursSlept: 'Sleep', walk: 'Walked outside', company: 'Company', options: ['Alone', 'Partner', 'Friends', 'Family'],
  },
  fr: {
    areas: [['Santé', 'Corps, sommeil et moral'], ['Travail', 'Emplois, projets et ce que j’apprends'], ['Amis', 'Les gens que je vois et que j’appelle']],
    own: 'Gratitude', template: 'Vie : l’essentiel',
    sleep: 'Sommeil', happiness: 'Bonheur', help: '5 pour un mois que je revivrais, 1 pour un mois que je préfère oublier.', weight: 'Poids',
    labels: ['Abominable', 'Difficile', 'Correct', 'Bon', 'Excellent'],
    hoursSlept: 'Nuits', walk: 'Marche dehors', company: 'Compagnie', options: ['Seul', 'En couple', 'Amis', 'Famille'],
  },
  es: {
    areas: [['Salud', 'Cuerpo, sueño y ánimo'], ['Trabajo', 'Empleos, proyectos y lo que aprendo'], ['Amigos', 'La gente que veo y llamo']],
    own: 'Gratitud', template: 'Vida: lo básico',
    sleep: 'Sueño', happiness: 'Felicidad', help: '5 es un mes que volvería a vivir, 1 uno que prefiero olvidar.', weight: 'Peso',
    labels: ['Pésimo', 'Difícil', 'Normal', 'Bueno', 'Excelente'],
    hoursSlept: 'Noches', walk: 'Paseo al aire libre', company: 'Compañía', options: ['Solo', 'En pareja', 'Amigos', 'Familia'],
  },
} as const;

const ICONS = ['🏃', '💼', '🤝'];
const COLORS = ['#2A9D8F', '#E9C46A', '#E76F51'];
const at = '2024-01-05T09:00:00.000Z';

/** May 2026 up to the day before the demo's: hours slept each night (h:mm), and whether the day had a walk outside. */
const SLEEP = [7.5, 6.75, 8, 7.25, 6.5, 7, 8.5, 9, 7.75, 6.25, 7, 7.5, 6.75];
const WALKS = [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1];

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
      {
        id: 4, areaId: 1, subAreaId: 1, name: words.hoursSlept, helpText: null, type: 'duration', frequency: 'day', direction: 'higher',
        minValue: 0, maxValue: 24, unit: 'hours', labels: [], position: 2, archived: false,
      },
      {
        id: 5, areaId: 1, subAreaId: null, name: words.walk, helpText: null, type: 'boolean', frequency: 'day', direction: 'higher',
        minValue: 0, maxValue: 1, unit: null, labels: [], position: 3, archived: false,
      },
      {
        id: 6, areaId: 3, subAreaId: null, name: words.company, helpText: null, type: 'choice', frequency: 'week', direction: 'neutral',
        minValue: null, maxValue: null, unit: null, labels: words.options.map((text, index) => ({ value: index + 1, label: text })), position: 0, archived: false,
      },
    ],
    values: [
      ...Object.entries(SCORES).map(([period, score]) => ({ metricId: 1, period, value: score === 'n/a' ? null : score, text: null, notApplicable: score === 'n/a' })),
      { metricId: 2, period: '2025', value: 72.5, text: null, notApplicable: false },
      { metricId: 2, period: '2026', value: 70, text: null, notApplicable: false },
      ...SLEEP.map((hours, index) => ({ metricId: 4, period: `2026-05-${String(index + 1).padStart(2, '0')}`, value: hours, text: null, notApplicable: false })),
      ...WALKS.map((walked, index) => ({ metricId: 5, period: `2026-05-${String(index + 1).padStart(2, '0')}`, value: walked, text: null, notApplicable: false })),
    ],
  };
}

const openLife = (page: Page, language: DemoLanguage, path: string) =>
  openDemo(page, language, path, { config: { lifeTracking: true }, life: life(language) });

const openSetup = (page: Page, language: DemoLanguage) => openDemo(page, language, '/life', { config: { lifeTracking: true }, life: {} });

const SHOTS: Record<string, Shot> = {
  'life-tracking-start': async (page, language) => {
    await openSetup(page, language);
    const start = page.locator('.life-setup');
    await expect(start.getByRole('radio')).toHaveCount(9);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-start', [page.locator('.life-page > p.life-muted'), start], { padding: 12 });
  },
  'life-tracking-pick-metrics': async (page, language) => {
    await openSetup(page, language);
    await page.getByRole('radio', { name: new RegExp(WORDS[language].template) }).check();
    await page.getByRole('button', { name: label(language, 'lifeSetupNext') }).click();
    const area = page.locator('.life-setup-area').first();
    await area.getByRole('textbox', { name: label(language, 'lifeSetupOwnMetricName') }).fill(WORDS[language].own);
    await area.getByRole('textbox', { name: label(language, 'lifeSetupOwnMetricName') }).press('Enter');
    await expect(area.getByRole('checkbox', { name: new RegExp(WORDS[language].own) })).toBeChecked();
    await page.locator(':focus').evaluate((element) => (element as HTMLElement).blur());
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-pick-metrics', page.locator('.life-setup'), { padding: 12 });
  },
  'life-tracking-areas': async (page, language) => {
    await openLife(page, language, '/life');
    const areas = page.locator('section[aria-labelledby="life-areas-title"]');
    await expect(areas.getByText(WORDS[language].areas[2][0])).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-areas', areas, { padding: 12 });
  },
  'life-tracking-grid': async (page, language) => {
    await openLife(page, language, '/life/1');
    const block = page.locator('.life-grid-block').filter({ has: page.getByRole('table', { name: WORDS[language].happiness, exact: true }) });
    await expect(block.getByRole('table')).toBeVisible();
    const notApplicable = label(language, 'lifeNotApplicableShort');
    await expect.poll(() => block.locator('input').evaluateAll((inputs, word) => inputs.some((input) => (input as HTMLInputElement).value === word), notApplicable)).toBe(true);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-grid', block, { padding: 12 });
  },
  'life-tracking-daily': async (page, language) => {
    await openLife(page, language, '/life/1');
    const block = page.locator('.life-grid-block').first();
    const table = block.getByRole('table');
    await expect(table.locator('input').first()).not.toHaveValue('');
    // The first two weeks of May, the days filled so far and today's row to fill
    const rows = table.locator('tbody tr');
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-daily', [block.locator('.life-month-nav'), table.locator('caption'), table.locator('thead'), rows.nth(0), rows.nth(13)], { padding: 12 });
  },
  'life-tracking-scores': async (page, language) => {
    await openLife(page, language, '/life/1');
    const section = page.locator('section[aria-labelledby="life-scores-title"]');
    const facts = section.locator('.life-scores-facts');
    await expect(facts.getByRole('definition').first()).not.toBeEmpty();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-scores', [section.locator('.life-section-header').first(), facts], { padding: 12 });
  },
  'life-tracking-chart': async (page, language) => {
    await openLife(page, language, '/life/1');
    const chart = page.locator('section[aria-labelledby="life-scores-title"] .life-chart').first();
    await expect(chart.getByRole('img')).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-chart', chart, { padding: 12 });
  },
  'life-tracking-choice': async (page, language) => {
    await openLife(page, language, '/life/3');
    const metrics = page.locator('section[aria-labelledby="life-metrics-title"]');
    await metrics.getByRole('button', { name: label(language, 'lifeEditNamed').replace('{name}', WORDS[language].company) }).click();
    const form = metrics.locator('form.life-form');
    await expect(form.getByRole('textbox', { name: label(language, 'lifeMetricOptionFor').replace('{number}', '4') })).toHaveValue(WORDS[language].options[3]);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-choice', form, { padding: 12 });
  },
};

describeShots(SHOTS);
