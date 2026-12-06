import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { goToView } from '../support/navigation';
import { expect, test, type Page } from '../support/test';

/**
 * Setting up Life tracking from the templates (ADR 0029 › Templates): the onboarding of a writer with nothing set up,
 * the writer's own metrics, undo, and a template merged later from /life/setup, in English, French and Spanish.
 */
const at = '2026-06-01T09:00:00.000Z';

const WORK: MockLifeOptions = {
  areas: [{ id: 1, name: 'Work', icon: '🧑‍💻', color: null, description: 'Mine', position: 0, archived: false, createdAt: at, updatedAt: at }],
  metrics: [{
    id: 1, areaId: 1, subAreaId: null, name: 'Stress', helpText: null, type: 'number', frequency: 'year', direction: 'lower',
    minValue: null, maxValue: null, unit: 'h', labels: [], position: 0, archived: false,
  }],
  values: [{ metricId: 1, period: '2025', value: 40, text: null, notApplicable: false }],
};

async function openLife(page: Page, options: { language?: 'en' | 'fr' | 'es'; theme?: 'dark' | 'light'; life?: MockLifeOptions } = {}) {
  return setupMockApp(page, {
    startAuthenticated: true,
    config: { language: options.language ?? 'en', theme: options.theme ?? 'dark', lifeTracking: true },
    life: options.life ?? {},
  });
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking setup', () => {
  test('walks a writer with nothing set up from a template to tracking, with a metric of their own, and undoes it', async ({ page }) => {
    const { state } = await openLife(page);
    await page.goto('/journal');
    await goToView(page, 'Life tracking');

    await expect(page.getByRole('heading', { level: 2, name: 'Choose where to start' })).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(9);
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Next: choose the metrics' }).click();
    await expect(page.getByRole('alert')).toHaveText('Choose a template, or choose the areas yourself.');

    await page.getByRole('radio', { name: /Work basics/ }).check();
    await page.getByRole('button', { name: 'Next: choose the metrics' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Choose the metrics' })).toBeFocused();
    const work = page.getByRole('group', { name: 'Work' });
    await expect(work.getByRole('checkbox', { checked: true })).toHaveCount(3);
    await expect(work.getByText('Rating 1–5 · Monthly · Lower is better')).toBeVisible();
    await work.getByRole('checkbox', { name: /Learning/ }).check();
    await work.getByRole('textbox', { name: 'Your own metric' }).fill('Meetings');
    await work.getByLabel('Type').selectOption('number');
    await work.getByRole('textbox', { name: 'Your own metric' }).press('Enter');
    await expect(work.getByRole('checkbox', { name: /Meetings/ })).toBeChecked();
    await expect(page.getByText('Chosen: 1 area, 5 metrics.')).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Start tracking' }).click();
    await expect(page.getByText('Added: 1 area, 5 metrics.')).toBeVisible();
    const areas = page.getByRole('region', { name: 'Areas' });
    await expect(areas.getByRole('link', { name: 'Work' })).toBeVisible();
    await expect(areas.getByText('5 metrics')).toBeVisible();
    expect(state.life.metrics.map((metric) => metric.name)).toEqual(['Productivity', 'Stress', 'Satisfaction', 'Learning', 'Meetings']);
    expect(state.life.metrics.find((metric) => metric.name === 'Stress')?.labels.at(-1)).toEqual({ value: 5, label: 'Stressful' });
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('The template was taken back.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
    expect(state.life.areas).toEqual([]);
    await expect(page.getByRole('heading', { level: 2, name: 'Choose where to start' })).toBeVisible();
  });

  test('merges a template into the writer’s areas from /life/setup, keeping what is theirs', async ({ page }) => {
    const { state } = await openLife(page, { life: WORK, theme: 'light' });
    await page.goto('/life');
    await page.getByRole('link', { name: 'Add from a template' }).click();
    await expect(page).toHaveURL(/\/life\/setup$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Add from a template' })).toBeVisible();

    await page.getByRole('radio', { name: /The full example/ }).check();
    await page.getByRole('button', { name: 'Next: choose the metrics' }).click();
    const work = page.getByRole('group', { name: 'Work' });
    await expect(work.getByText('You have this area: only its missing metrics are added.')).toBeVisible();
    await expect(page.getByRole('group')).toHaveCount(11);
    // The example's logs come with their areas (slice 6)
    await expect(page.getByRole('group', { name: 'Travels' }).getByRole('checkbox', { name: /Trips/ })).toBeChecked();
    await expect(page.getByText('Chosen: 11 areas, 86 metrics. And 5 logs.')).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Start tracking' }).click();

    await expect(page).toHaveURL(/\/life$/);
    await expect(page.getByText('Already yours and kept as they were: 1 area, 1 metric.')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Areas' }).getByRole('link')).toHaveText(['Work', 'Life', 'Health', 'Passions', 'Socials', 'Workout', 'Finances', 'Assets', 'Travels', 'Activities', 'Goods']);
    expect(state.life.logs.map((log) => log.name)).toEqual(['Past relationships', 'Trips', 'Festivals', 'Books', 'Purchases']);
    const kept = state.life.metrics.filter((metric) => metric.areaId === 1);
    expect(kept[0]).toMatchObject({ id: 1, name: 'Stress', type: 'number', unit: 'h' });
    expect(kept.map((metric) => metric.name)).toEqual(['Stress', 'Productivity', 'Satisfaction', 'Confidence', 'Learning', 'Coding']);
    expect(state.life.areas[0]).toMatchObject({ icon: '🧑‍💻', description: 'Mine' });

    await page.reload();
    await expect(page.getByRole('region', { name: 'Areas' })).toBeVisible();
    await expect(page.getByText(/Already yours/)).toHaveCount(0);
  });

  test('speaks French: areas chosen one by one', async ({ page }) => {
    const { state } = await openLife(page, { language: 'fr' });
    await page.goto('/life');
    await page.getByRole('radio', { name: /Choisir les domaines moi-même/ }).check();
    await page.getByRole('checkbox', { name: /Santé/ }).check();
    await page.getByRole('button', { name: 'Suivant : choisir les indicateurs' }).click();
    const health = page.getByRole('group', { name: 'Santé' });
    await expect(health.getByRole('checkbox', { checked: true })).toHaveCount(17);
    await expect(health.getByText('Corps · Note 1–5 · Annuel · Plus haut, c’est mieux').first()).toBeVisible();
    await health.getByRole('checkbox', { name: /Hallucinations/ }).uncheck();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Commencer le suivi' }).click();

    await expect(page.getByText('Ajoutés : 1 domaine, 16 indicateurs.')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Domaines' }).getByText('16 indicateurs')).toBeVisible();
    expect(state.life.subAreas.map((subArea) => subArea.name)).toEqual(['Esprit', 'Corps', 'Substances']);
    await expectAccessible(page);
  });

  test('speaks Spanish, and fits a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLife(page, { language: 'es', theme: 'light' });
    await page.goto('/life');
    await page.getByRole('radio', { name: /Finanzas: lo básico/ }).check();
    await page.getByRole('button', { name: 'Siguiente: elegir los indicadores' }).click();
    await expect(page.getByRole('group', { name: 'Finanzas' }).getByText('Número · € · 0– · Mensual · Más alto es mejor')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Empezar el seguimiento' }).click();
    await expect(page.getByText('Añadidos: 1 ámbito, 4 indicadores.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Deshacer' })).toBeVisible();
  });
});
