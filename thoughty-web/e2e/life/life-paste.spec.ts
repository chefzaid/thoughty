import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 11: a block of cells selected with Shift, copied and pasted to and from a spreadsheet (with the
 * browser's clipboard), filled down and right, refused cells listed, cells not typed in skipped, and the last paste or
 * fill taken back, in English, French and Spanish, with axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const NAMES = {
  en: { area: 'Health', mood: 'Mood', weight: 'Weight', score: 'Score', yearly: 'Yearly metrics', trips: 'Trips' },
  fr: { area: 'Santé', mood: 'Humeur', weight: 'Poids', score: 'Score', yearly: 'Indicateurs annuels', trips: 'Voyages' },
  es: { area: 'Salud', mood: 'Ánimo', weight: 'Peso', score: 'Puntuación', yearly: 'Indicadores anuales', trips: 'Viajes' },
} as const;

/** Health with a monthly Mood (1 to 5) and Weight, a Score worked out from Mood, and yearly Trips with a formula doubling them. */
function life(language: Language): MockLifeOptions {
  const names = NAMES[language];
  const metric = { areaId: 1, subAreaId: null, helpText: null, direction: 'higher' as const, labels: [], archived: false, unit: null };
  return {
    areas: [{ id: 1, name: names.area, icon: null, color: null, description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [
      { ...metric, id: 1, name: names.mood, type: 'rating', frequency: 'month', minValue: 1, maxValue: 5, position: 0 },
      { ...metric, id: 2, name: names.weight, type: 'number', frequency: 'month', minValue: 0, maxValue: 300, position: 1, unit: 'kg' },
      { ...metric, id: 3, name: names.score, type: 'formula', frequency: 'month', minValue: null, maxValue: null, position: 2, formula: '{1} * 2' },
      { ...metric, id: 4, name: names.trips, type: 'number', frequency: 'year', minValue: 0, maxValue: null, position: 3 },
      { ...metric, id: 5, name: `${names.trips} × 2`, type: 'formula', frequency: 'year', minValue: null, maxValue: null, position: 4, formula: '{4} * 2' },
    ],
    values: [
      { metricId: 1, period: '2025-01', value: 4, text: null, notApplicable: false },
      { metricId: 1, period: '2025-02', value: 2, text: null, notApplicable: false },
      { metricId: 2, period: '2025-01', value: 71.5, text: null, notApplicable: false },
    ],
  };
}

async function openLife(page: Page, language: Language) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true }, life: life(language) });
  await page.goto('/life/1');
  return app;
}

const writeClipboard = (page: Page, text: string) => page.evaluate((value) => navigator.clipboard.writeText(value), text);
const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const valuesOf = (app: Awaited<ReturnType<typeof openLife>>, metricId: number) =>
  app.state.life.values.filter((value) => value.metricId === metricId).map((value) => [value.period, value.notApplicable ? 'n/a' : value.value]).sort();

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking copy, paste and fill', () => {
  test('selects a block with Shift, copies it, pastes a spreadsheet’s block with refusals, and takes the paste back, in English', async ({ page }) => {
    const app = await openLife(page, 'en');
    const mood = page.getByRole('table', { name: 'Mood' });
    await mood.getByRole('textbox', { name: 'Mood, January 2025' }).click();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await expect(page.getByText('3 cells selected, from Mood, January 2025 to Mood, March 2025.')).toBeAttached();
    await expect(mood.locator('td.life-grid-selected')).toHaveCount(3);
    await page.keyboard.press('ControlOrMeta+C');
    await expect.poll(() => readClipboard(page)).toBe('4\t2\t');
    await expect(page.getByText('3 cells copied.')).toBeAttached();

    // A block copied from a spreadsheet: two rows of three, one value off the scale, one empty cell over a value
    await mood.getByRole('textbox', { name: 'Mood, February 2025' }).click();
    await expect(mood.locator('td.life-grid-selected')).toHaveCount(0);
    await writeClipboard(page, '\t5\t9\r\nn/a\t3\t1\r\n');
    await page.keyboard.press('ControlOrMeta+V');
    const status = page.locator('.life-grid-block').filter({ has: mood }).getByRole('status');
    await expect(status).toHaveText('4 values pasted. 1 cell emptied. 1 refused:');
    await expect(page.getByText('Mood, April 2025: Type a whole number from 1 to 5.')).toBeVisible();
    await expect.poll(() => valuesOf(app, 1)).toEqual([['2025-01', 4], ['2025-03', 5], ['2026-02', 'n/a'], ['2026-03', 3], ['2026-04', 1]]);
    await expect(mood.getByRole('textbox', { name: 'Mood, February 2026' })).toHaveValue('n/a');
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Undo the paste' }).click();
    await expect(status).toHaveText('5 values put back as they were.');
    await expect.poll(() => valuesOf(app, 1)).toEqual([['2025-01', 4], ['2025-02', 2]]);
    await expect(page.getByRole('button', { name: 'Undo the paste' })).toHaveCount(0);
  });

  test('fills down from the keyboard, pastes one value into a block, and undoes with Ctrl+Z, in French', async ({ page }) => {
    const app = await openLife(page, 'fr');
    const weight = page.getByRole('table', { name: 'Poids (kg)' });
    // Janvier 2025 down to janvier 2026: the cell above is copied into the selected one
    await weight.getByRole('textbox', { name: 'Poids, janvier 2026' }).click();
    await page.keyboard.press('ControlOrMeta+D');
    const status = page.locator('.life-grid-block').filter({ has: weight }).getByRole('status');
    await expect(status).toHaveText('1 valeur recopiée.');
    await expect(weight.getByRole('textbox', { name: 'Poids, janvier 2026' })).toHaveValue('71,5');

    // A decimal comma pasted into a block, then filled right across three months
    await writeClipboard(page, '72,25');
    await weight.getByRole('textbox', { name: 'Poids, février 2026' }).click();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('ControlOrMeta+V');
    await expect(status).toHaveText('3 valeurs collées.');
    await expect.poll(() => valuesOf(app, 2)).toEqual([['2025-01', 71.5], ['2026-01', 71.5], ['2026-02', 72.25], ['2026-03', 72.25], ['2026-04', 72.25]]);
    await page.keyboard.press('ControlOrMeta+Z');
    await expect(status).toHaveText('3 valeurs remises comme avant.');
    await expect.poll(() => valuesOf(app, 2)).toEqual([['2025-01', 71.5], ['2026-01', 71.5]]);

    // Nothing to the left of January to fill right from
    await page.getByRole('table', { name: 'Humeur' }).getByRole('textbox', { name: 'Humeur, janvier 2026' }).click();
    await page.getByRole('group', { name: 'Cases sélectionnées de Humeur' }).getByRole('button', { name: 'Recopier à droite' }).click();
    await expect(page.locator('.life-grid-block').filter({ has: page.getByRole('table', { name: 'Humeur' }) }).getByRole('status'))
      .toHaveText('Rien à recopier : sélectionnez les cases à copier et celles en dessous ou à leur droite.');
    await expectAccessible(page);
  });

  test('pastes across the yearly grid, skips a formula’s cells and refuses what a metric does not take, in Spanish', async ({ page }) => {
    const app = await openLife(page, 'es');
    const yearly = page.getByRole('table', { name: NAMES.es.yearly });
    await yearly.getByRole('textbox', { name: 'Viajes, 2024' }).click();
    await writeClipboard(page, '2\t3\tmuchos\t7\n1\t1\n');
    await page.keyboard.press('ControlOrMeta+V');
    const status = page.locator('.life-grid-block').filter({ has: yearly }).getByRole('status');
    await expect(status).toHaveText('2 valores pegados. 2 celdas omitidas: calculadas, contadas o fuera de sus fechas, no se escriben. 1 valor caía fuera de la cuadrícula y se dejó fuera. 1 rechazado:');
    await expect(page.getByText('Viajes, 2026: Escribe un número, n/a cuando no aplique, o déjalo vacío si no hay datos.')).toBeVisible();
    await expect.poll(() => valuesOf(app, 4)).toEqual([['2024', 2], ['2025', 3]]);
    await expectAccessible(page);
  });
});
