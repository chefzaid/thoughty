import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeMetric, MockLifeOptions, MockLifeValue } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking's scores and charts (ADR 0029, slice 5): an area's averages, a metric's scores, runs, shares and trend
 * chart with its table, the metrics on the same scale charted together, and the grids' heatmap colours, worked out from
 * the values as they are saved, in English, French and Spanish, with quiet mode, the privacy blur and high contrast.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

const metric = (fields: Partial<MockLifeMetric> & Pick<MockLifeMetric, 'id' | 'name'>): MockLifeMetric => ({
  areaId: 1, subAreaId: null, helpText: null, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5, unit: null, labels: [],
  position: fields.id, archived: false,
  ...fields,
});
const scores = (metricId: number, byMonth: Record<string, number | 'n/a'>): MockLifeValue[] => Object.entries(byMonth).map(([period, value]) => (
  value === 'n/a'
    ? { metricId, period, value: null, text: null, notApplicable: true }
    : { metricId, period, value, text: null, notApplicable: false }
));

const NAMES = {
  en: { area: 'Life', happiness: 'Happiness', stress: 'Stress', weight: 'Weight' },
  fr: { area: 'Vie', happiness: 'Bonheur', stress: 'Stress', weight: 'Poids' },
  es: { area: 'Vida', happiness: 'Felicidad', stress: 'Estrés', weight: 'Peso' },
} as const;
const QUALITY = {
  en: ['Abysmal', 'Bad', 'Average', 'Good', 'Excellent'],
  fr: ['Exécrable', 'Mauvais', 'Moyen', 'Bon', 'Excellent'],
  es: ['Pésimo', 'Malo', 'Normal', 'Bueno', 'Excelente'],
} as const;

/**
 * Happiness out of 10 until the end of 2024, then out of 5: 2025 averages 3.5 (one month not applicable, December
 * missing), 2026 4.4 so far; Stress, lower is better; a yearly Weight with no better way.
 */
function life(language: keyof typeof NAMES): MockLifeOptions {
  const names = NAMES[language];
  return {
    areas: [{ id: 1, name: names.area, icon: '🌱', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [
      metric({ id: 1, name: names.happiness, minValue: 1, maxValue: 10, archived: true, endsOn: '2024-12-31' }),
      metric({ id: 2, name: names.happiness, labels: QUALITY[language].map((label, index) => ({ value: index + 1, label })), startsOn: '2025-01-01', replacesMetricId: 1, position: 1 }),
      metric({ id: 3, name: names.stress, direction: 'lower', position: 2 }),
      metric({ id: 4, name: names.weight, type: 'number', frequency: 'year', direction: 'neutral', minValue: 0, maxValue: null, unit: 'kg', position: 3 }),
    ],
    values: [
      ...scores(1, { '2024-10': 6, '2024-11': 8, '2024-12': 7 }),
      ...scores(2, {
        '2025-01': 3, '2025-02': 4, '2025-03': 4, '2025-04': 2, '2025-05': 'n/a', '2025-06': 3, '2025-07': 4, '2025-08': 5,
        '2025-09': 4, '2025-10': 3, '2025-11': 3, '2026-01': 4, '2026-02': 5, '2026-03': 5, '2026-04': 4, '2026-05': 4,
      }),
      ...scores(3, { '2025-11': 4, '2025-12': 3, '2026-01': 2, '2026-02': 2, '2026-03': 1, '2026-04': 2, '2026-05': 3 }),
      { metricId: 4, period: '2024', value: 80, text: null, notApplicable: false },
      { metricId: 4, period: '2025', value: 77.5, text: null, notApplicable: false },
    ],
  };
}

async function openScores(page: Page, language: keyof typeof NAMES, config: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: 'dark', lifeTracking: true, ...config }, life: life(language) });
  await page.goto('/life/1');
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

const cellBox = (page: Page, name: string) => page.locator('td').filter({ has: page.getByRole('textbox', { name, exact: true }) });
const tableOf = (page: Page, name: string) => page.getByRole('table', { name, exact: true });
const rowOf = (page: Page, table: string, row: string) => tableOf(page, table).getByRole('row').filter({ has: page.getByRole('rowheader', { name: row, exact: true }) });

test.describe('Life tracking scores and charts', () => {
  test('averages each metric, charts it with its table, colours the grids and follows each value saved, in English', async ({ page }) => {
    await openScores(page, 'en');
    const section = page.getByRole('region', { name: 'Scores and charts' });

    // The averages leave out not applicable and no data; the earlier Happiness out of 10 is not one of them
    await expect(rowOf(page, 'Averages', 'Happiness').getByRole('cell')).toHaveText(
      ['3.8 · Good', '4.4 · Good', '3.5 · Good', '2 · BadApril 2025', '5 · ExcellentMarch 2026'],
    );
    await expect(rowOf(page, 'Averages', 'Stress').getByRole('cell').first()).toHaveText('2.4');
    await expect(rowOf(page, 'Averages', 'Weight (kg)').getByRole('cell')).toHaveText(['78.75 kg', '—No data', '77.5 kg', '77.5 kg2025', '80 kg2024']);

    // The grids' colours follow each metric's better way, with a bar that says the same
    await expect(page.getByText('The bar under a value grows the better (or the higher) it is.')).toBeVisible();
    await expect(cellBox(page, 'Happiness, August 2025')).toHaveClass(/life-heat--good-4/);
    await expect(cellBox(page, 'Happiness, April 2025')).toHaveClass(/life-heat--good-1/);
    await expect(cellBox(page, 'Stress, March 2026')).toHaveClass(/life-heat--good-4/);
    await expect(cellBox(page, 'Weight, 2024')).toHaveClass(/life-heat--scale-4/);
    await expect(cellBox(page, 'Happiness, May 2025')).not.toHaveClass(/life-heat/);

    // One metric's scores: facts, runs, chart and tables
    const facts = section.locator('.life-scores-facts');
    await expect(facts.getByRole('definition')).toHaveText([
      '3.8 · Good', '2 · BadApril 2025', '5 · ExcellentMarch 2026', '4.0 · Good', '0.83', 'May 2026: your 4th best month of 15',
      '5 months in a row, January 2026 to May 2026', '2 months in a row, October 2025 to November 2025', '15', '1', '1',
    ]);
    await expect(section.getByRole('img', { name: 'Happiness over time' })).toBeVisible();
    await expect(section.getByText('Before, as Happiness (Rating 1–10 · Monthly) until December 31, 2024, on another scale: its scores stay apart.')).toBeVisible();
    await expect(rowOf(page, 'Share of periods at each value: Happiness', '2025').getByRole('cell')).toHaveText(['0%', '10%', '40%', '40%', '10%']);
    await expectAccessible(page);

    await section.getByRole('button', { name: 'Show as table' }).first().click();
    await expect(section.getByRole('button', { name: 'Show as table' }).first()).toHaveAttribute('aria-pressed', 'true');
    await expect(rowOf(page, 'Happiness over time', 'May 2025').getByRole('cell')).toHaveText(['—No data', '3.5 · Good']);
    await expectAccessible(page);

    // The metrics on the same scale, year by year
    const together = section.locator('.life-scores-panel').filter({ hasText: 'Metrics on the same scale' });
    await expect(together.getByRole('img', { name: 'Yearly averages: Rating 1–5' })).toBeVisible();
    await together.getByRole('button', { name: 'Show as table' }).click();
    await expect(rowOf(page, 'Yearly averages: Rating 1–5', '2026').getByRole('cell')).toHaveText(['4.4', '2.0']);

    // Another metric, lower is better
    await section.getByLabel('Scores of').selectOption({ label: 'Stress' });
    await expect(section.getByRole('img', { name: 'Stress over time' })).toBeVisible();
    await expect(facts.locator('div').filter({ hasText: 'Best run' }).getByRole('definition')).toHaveText('4 months in a row, January 2026 to April 2026');

    // A value saved changes the scores at once: December 2025 is no longer missing
    await page.getByRole('textbox', { name: 'Happiness, December 2025', exact: true }).fill('1');
    await page.getByRole('textbox', { name: 'Happiness, December 2025', exact: true }).press('Tab');
    await expect(rowOf(page, 'Averages', 'Happiness').getByRole('cell').nth(2)).toHaveText('3.3 · Average');
    await expect(cellBox(page, 'Happiness, December 2025')).toHaveClass(/life-heat--good-0/);
  });

  test('leaves out the counts in quiet mode and reads in French, in the light theme', async ({ page }) => {
    await openScores(page, 'fr', { theme: 'light', quietMode: true });
    const section = page.getByRole('region', { name: 'Scores et graphiques' });
    await expect(rowOf(page, 'Moyennes', 'Bonheur').getByRole('cell').first()).toHaveText('3,8 · Bon');
    await expect(section.locator('.life-scores-facts').getByRole('term')).toHaveText(['Moyenne', 'Plus bas', 'Plus haut', 'Médiane', 'Écart type', 'Meilleure série', 'Pire série']);
    await expect(tableOf(page, 'Bonheur par année').getByRole('columnheader')).toHaveText(['Année', 'Moyenne', 'Médiane', 'Plus bas', 'Plus haut']);
    await expect(section.locator('.life-scores-facts div').filter({ hasText: 'Meilleure série' }).getByRole('definition')).toHaveText('5 mois d’affilée, de janvier 2026 à mai 2026');
    await expect(page.getByText('Moins bien', { exact: true })).toBeVisible();
    await expect(section.getByRole('img', { name: 'Bonheur au fil du temps' })).toBeVisible();
    await expectAccessible(page);
  });

  test('blurs the scores and the colours, and reads in Spanish in high contrast on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openScores(page, 'es', { highContrast: true });
    const section = page.getByRole('region', { name: 'Puntuaciones y gráficos' });
    await expect(rowOf(page, 'Medias', 'Felicidad').getByRole('cell').first()).toHaveText('3,8 · Bueno');
    await expect(section.getByRole('img', { name: 'Felicidad a lo largo del tiempo' })).toBeVisible();
    await expect(section.getByRole('img', { name: 'Medias anuales: Puntuación 1–5' })).toBeVisible();
    await expect(cellBox(page, 'Felicidad, agosto 2025')).toHaveClass(/life-heat--good-4/);
    await expectAccessible(page);
    // The page does not scroll sideways: wide tables scroll in their own box
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await page.getByRole('button', { name: 'Desenfocar el texto de las entradas' }).click();
    await expect(section.locator('.life-chart-plot').first()).toHaveCSS('filter', /blur/);
    await expect(rowOf(page, 'Medias', 'Felicidad').locator('.privacy-text').first()).toHaveCSS('filter', /blur/);
    const heated = await cellBox(page, 'Felicidad, agosto 2025').evaluate((cell) => getComputedStyle(cell).backgroundImage);
    expect(heated).toBe('none');
  });
});
