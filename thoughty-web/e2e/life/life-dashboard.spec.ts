import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { goToView } from '../support/navigation';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 13: a first dashboard started from an overview, widgets added, moved from the keyboard and taken
 * off, several dashboards as tabs, the area scores with the wheel of life compared across periods, the weights in the
 * area and metric forms, a metric's median, quarters and moving average, and the life records beside the journal's in
 * Stats, in English, French and Spanish, with axe.
 */
const NOW = new Date('2026-12-06T10:00:00');
const at = '2026-01-05T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const NAMES = {
  en: { life: 'Life', work: 'Work', health: 'Health', assets: 'Assets', happiness: 'Happiness', stress: 'Stress', energy: 'Energy', worth: 'Net worth', books: 'Books' },
  fr: { life: 'Vie', work: 'Travail', health: 'Santé', assets: 'Patrimoine', happiness: 'Bonheur', stress: 'Stress', energy: 'Énergie', worth: 'Patrimoine net', books: 'Livres' },
  es: { life: 'Vida', work: 'Trabajo', health: 'Salud', assets: 'Patrimonio', happiness: 'Felicidad', stress: 'Estrés', energy: 'Energía', worth: 'Patrimonio neto', books: 'Libros' },
} as const;

/**
 * Life, Work and Health each with a rating month by month since September 2025, Assets with a yearly net worth and a
 * Books log; `dashboards` adds dashboards.
 */
function life(language: Language, dashboards: MockLifeOptions['dashboards'] = []): MockLifeOptions {
  const names = NAMES[language];
  const area = (id: number, name: string, icon: string) => ({ id, name, icon, color: null, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  const rating = { subAreaId: null, helpText: null, type: 'rating' as const, frequency: 'month' as const, minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 };
  const months = ['2025-09', '2025-10', '2025-11', '2025-12', '2026-09', '2026-10', '2026-11'];
  const series = (metricId: number, scores: number[]) => months.map((period, index) => ({ metricId, period, value: scores[index]!, text: null, notApplicable: false }));
  return {
    areas: [area(1, names.life, '🌱'), area(2, names.work, '💼'), area(3, names.health, '🩺'), area(4, names.assets, '🏦')],
    metrics: [
      { ...rating, id: 1, areaId: 1, name: names.happiness, direction: 'higher' },
      { ...rating, id: 2, areaId: 2, name: names.stress, direction: 'lower' },
      { ...rating, id: 3, areaId: 3, name: names.energy, direction: 'higher' },
      { ...rating, id: 4, areaId: 4, name: names.worth, type: 'number', frequency: 'year', direction: 'higher', minValue: null, maxValue: null, unit: '€' },
    ],
    values: [
      ...series(1, [3, 3, 4, 4, 4, 5, 4]),
      ...series(2, [4, 4, 3, 3, 2, 2, 3]),
      ...series(3, [2, 3, 3, 2, 4, 4, 5]),
      { metricId: 4, period: '2025', value: 90000, text: null, notApplicable: false },
      { metricId: 4, period: '2026', value: 102500, text: null, notApplicable: false },
    ],
    logs: [{ id: 5, areaId: 1, name: names.books, icon: '📚', position: 0, archived: false }],
    logFields: [],
    logItems: [['2026-10-02', 'Dune'], ['2026-11-20', 'Middlemarch']].map(([occurredOn, title], index) => ({
      id: 150 + index, logId: 5, title: title!, status: 'done' as const, occurredOn: occurredOn!, endedOn: null, createdAt: at, updatedAt: at, values: [],
    })),
    dashboards,
  };
}

async function openLife(page: Page, language: Language, path: string, options: MockLifeOptions, extra: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true, ...extra }, life: options });
  await page.goto(path);
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

const money = (language: Language) => ({
  id: 2,
  name: language === 'es' ? 'Dinero' : 'Money',
  position: 1,
  widgets: [
    { id: 20, dashboardId: 2, kind: 'latest' as const, metricId: 4, logId: null, chart: null, span: null, position: 0 },
    { id: 21, dashboardId: 2, kind: 'log' as const, metricId: null, logId: 5, chart: null, span: null, position: 1 },
  ],
});

test.describe('Life tracking dashboards and area scores', () => {
  test('starts a dashboard from an overview, then adds, moves and takes off widgets, in English', async ({ page }) => {
    const app = await openLife(page, 'en', '/life', life('en'));
    await page.getByRole('link', { name: 'Dashboards' }).click();
    await expect(page).toHaveURL(/\/life\/dashboard$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Your first dashboard' })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Start with an overview' }).click();
    await expect.poll(() => app.state.life.dashboards.map((dashboard) => [dashboard.name, dashboard.widgets.map((widget) => widget.kind)]))
      .toEqual([['Overview', ['scores', 'wheel', 'goals', 'habits', 'activity', 'moods']]]);

    const scores = page.getByRole('region', { name: 'Scores month by month' });
    await expect(scores.getByRole('img', { name: 'Scores month by month' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Wheel of life' }).getByRole('img', { name: 'Wheel of life' })).toHaveAttribute('aria-describedby', /.+/);
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Arrange' }).click();
    await page.getByRole('button', { name: 'Add a widget' }).click();
    const form = page.getByRole('group', { name: 'New widget' });
    await form.getByRole('combobox', { name: 'Metric' }).selectOption({ label: 'Happiness' });
    await form.getByRole('combobox', { name: 'Chart' }).selectOption('heatmap');
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Add a widget' }).click();
    const heat = page.getByRole('region', { name: 'Happiness' });
    await expect(heat.getByRole('table', { name: 'Happiness' })).toContainText('2026');
    await expect.poll(() => app.state.life.dashboards[0]!.widgets.at(-1)).toMatchObject({ kind: 'metric', metricId: 1, chart: 'heatmap', position: 6 });

    await page.getByRole('button', { name: 'Move Happiness' }).focus();
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('button', { name: 'Move Happiness' })).toBeFocused();
    await expect.poll(() => app.state.life.dashboards[0]!.widgets.map((widget) => widget.kind)).toEqual(['scores', 'wheel', 'goals', 'habits', 'activity', 'metric', 'moods']);
    await page.getByRole('button', { name: 'Take Moods off the dashboard' }).click();
    await page.getByRole('alertdialog', { name: 'Take this widget off?' }).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('region', { name: 'Moods' })).toHaveCount(0);
    await expect.poll(() => app.state.life.dashboards[0]!.widgets).toHaveLength(6);
  });

  test('compares area scores and the wheel of life across periods, and weighs an area, in French', async ({ page }) => {
    const app = await openLife(page, 'fr', '/life/scores', life('fr'));
    await expect(page.getByRole('heading', { level: 1, name: 'Scores des domaines' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Scores mois par mois' })).toBeVisible();
    await page.getByRole('combobox', { name: 'Graphique' }).selectOption('heatmap');
    const heat = page.getByRole('table', { name: 'Scores mois par mois' });
    await expect(heat.getByRole('rowheader')).toHaveText(['Score de vie', 'Vie', 'Travail', 'Santé']);

    const wheel = page.getByRole('region', { name: 'Roue de la vie' });
    await expect(wheel.getByRole('combobox', { name: 'Période', exact: true })).toHaveValue('2026');
    await expect(wheel.getByRole('combobox', { name: 'Comparer avec' })).toHaveValue('2025');
    await wheel.getByRole('button', { name: 'Afficher en tableau' }).click();
    await expect(wheel.getByRole('row').nth(1)).toContainText('Vie');
    await expect(wheel.getByRole('columnheader', { name: 'Écart' })).toBeVisible();
    await expectAccessible(page);

    await page.goto('/life');
    await page.getByRole('button', { name: 'Modifier Travail' }).click();
    await page.getByRole('combobox', { name: 'Poids dans le score de vie' }).selectOption('3');
    await page.getByRole('button', { name: 'Enregistrer' }).click();
    await expect.poll(() => app.state.life.areas.find((each) => each.id === 2)?.scoreWeight).toBe(3);
  });

  test('moves between dashboards as tabs, shows a net worth and a log, and weighs a metric, in Spanish', async ({ page }) => {
    const overview = { id: 1, name: 'Resumen', position: 0, widgets: [{ id: 10, dashboardId: 1, kind: 'scores' as const, metricId: null, logId: null, chart: 'bar' as const, span: 'year' as const, position: 0 }] };
    const app = await openLife(page, 'es', '/life/dashboard', life('es', [overview, money('es')]));
    await expect(page.getByRole('tab', { name: 'Resumen' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Resumen' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Dinero' })).toBeFocused();
    const worth = page.getByRole('region', { name: 'Patrimonio neto' });
    await expect(worth.getByText('102.500 €')).toBeVisible();
    await expect(worth.getByText('+12.500 € desde 2025')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Libros' }).getByText('Middlemarch')).toBeVisible();
    await expectAccessible(page);

    await page.goto('/life/3');
    await page.getByRole('button', { name: 'Editar Energía' }).click();
    await page.getByRole('combobox', { name: 'Peso en la puntuación del ámbito' }).selectOption('0');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect.poll(() => app.state.life.metrics.find((each) => each.id === 3)?.scoreWeight).toBe(0);
  });

  test('shows a metric’s median, quarters and moving average, and the life records in Stats, in English', async ({ page }) => {
    await openLife(page, 'en', '/life/1', life('en'));
    await expect(page.getByRole('term').filter({ hasText: 'Median' })).toBeVisible();
    await expect(page.getByText('Latest record')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Happiness by quarter' })).toBeVisible();
    await page.getByRole('combobox', { name: 'Moving average' }).selectOption('3');
    await expect(page.getByText('Moving average (3 periods)', { exact: true })).toBeVisible();

    await goToView(page, 'Stats');
    const records = page.getByRole('region', { name: 'Life records' });
    await expect(records.getByRole('link', { name: 'Work › Stress' })).toBeVisible();
    await expectAccessible(page);
  });

  test('leaves out how much is written in quiet mode, in Spanish', async ({ page }) => {
    const activity = { id: 1, name: 'Resumen', position: 0, widgets: [{ id: 10, dashboardId: 1, kind: 'activity' as const, metricId: null, logId: null, chart: null, span: null, position: 0 }] };
    await openLife(page, 'es', '/life/dashboard', life('es', [activity]), { quietMode: true });
    await expect(page.getByText('El modo tranquilo deja fuera cuánto escribes.')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Actividad de escritura' })).toHaveCount(0);
    await expectAccessible(page);
  });
});
