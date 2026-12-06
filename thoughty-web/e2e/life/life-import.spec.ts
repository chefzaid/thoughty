import { buildXlsx } from '../../src/test/xlsxFixture';
import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import { goToView } from '../support/navigation';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 11: the spreadsheet import (`/life/import`), a CSV or Excel file read in the browser as year ×
 * month grids, a row per date or a value per row, matched to the writer's metrics, checked before anything is
 * recorded, imported and taken back, in English, French and Spanish, with axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const NAMES = {
  en: { area: 'Health', mood: 'Mood', weight: 'Weight', sleep: 'Sleep' },
  fr: { area: 'Santé', mood: 'Humeur', weight: 'Poids', sleep: 'Sommeil' },
  es: { area: 'Salud', mood: 'Ánimo', weight: 'Peso', sleep: 'Sueño' },
} as const;

/** Health with a monthly Mood (1 to 5), a monthly Weight and a daily Sleep, tracked from 2020; Mood holds January 2025. */
function life(language: Language): MockLifeOptions {
  const names = NAMES[language];
  const metric = { areaId: 1, subAreaId: null, helpText: null, direction: 'higher' as const, labels: [], archived: false, unit: null };
  return {
    areas: [{ id: 1, name: names.area, icon: null, color: null, description: null, position: 0, archived: false, createdAt: at, updatedAt: at, startsOn: '2020-01-01' }],
    metrics: [
      { ...metric, id: 1, name: names.mood, type: 'rating', frequency: 'month', minValue: 1, maxValue: 5, position: 0 },
      { ...metric, id: 2, name: names.weight, type: 'number', frequency: 'month', minValue: 0, maxValue: 300, position: 1, unit: 'kg' },
      { ...metric, id: 3, name: names.sleep, type: 'duration', frequency: 'day', minValue: null, maxValue: null, position: 2, unit: 'hours' },
    ],
    values: [{ metricId: 1, period: '2025-01', value: 4, text: null, notApplicable: false }],
  };
}

async function openImport(page: Page, language: Language) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true }, life: life(language) });
  await page.goto('/life');
  return app;
}

const valuesOf = (app: Awaited<ReturnType<typeof openImport>>, metricId: number) =>
  app.state.life.values.filter((value) => value.metricId === metricId).map((value) => [value.period, value.notApplicable ? 'n/a' : value.value]).sort();

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking spreadsheet import', () => {
  test('reads year × month grids from a CSV file, keeps or replaces what is recorded, imports and takes it back, in English', async ({ page }) => {
    const app = await openImport(page, 'en');
    await page.getByRole('link', { name: 'Import from a spreadsheet' }).click();
    await expect(page).toHaveURL(/\/life\/import$/);
    const csv = [
      'Mood,,,,,,,,,,,,,',
      'Year,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec,Average',
      '2025,3,4,7,,n/a,,,,,,,,3.5',
      '2019,5,,,,,,,,,,,,5',
      '',
      'Weight,January,February,March,April,May,June,July,August,September,October,November,December',
      '2025,71.5,71.25,,,,,,,,,,',
    ].join('\n');
    await page.getByLabel('Spreadsheet file').setInputFiles({ name: 'history.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await expect(page.getByText('history.csv is read.')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Year × month grids' })).toBeChecked();
    await expect(page.getByRole('combobox', { name: 'Mood (A2)' })).toHaveValue('1');
    await expect(page.getByRole('combobox', { name: 'Weight (A6)' })).toHaveValue('2');
    await expect(page.getByText('4 new values · 1 period keeps the value it holds · 2 refused:')).toBeVisible();
    await expect(page.getByText('D3 · Mood, March 2025: Type a whole number from 1 to 5.')).toBeVisible();
    await expect(page.getByText('B4 · Mood, January 2019: outside the dates the metric is tracked within.')).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('checkbox', { name: 'Replace values already recorded' }).check();
    await expect(page.getByText('4 new values · 1 replaces a value recorded · 2 refused:')).toBeVisible();
    await page.getByRole('button', { name: 'Import 5 values' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'values imported' })).toHaveText('5 values imported.');
    await expect.poll(() => valuesOf(app, 1)).toEqual([['2025-01', 3], ['2025-02', 4], ['2025-05', 'n/a']]);
    await expect.poll(() => valuesOf(app, 2)).toEqual([['2025-01', 71.5], ['2025-02', 71.25]]);
    await expect(page.getByText('5 already recorded · 2 refused:')).toBeVisible();

    await page.getByRole('button', { name: 'Undo the import' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'as they were' })).toHaveText('5 values put back as they were.');
    await expect.poll(() => valuesOf(app, 1)).toEqual([['2025-01', 4]]);
    await expect.poll(() => valuesOf(app, 2)).toEqual([]);
  });

  test('reads a row per date from the second sheet of an Excel workbook, with Excel’s days, in French', async ({ page }) => {
    const app = await openImport(page, 'fr');
    await goToView(page, 'Suivi de vie', 'fr');
    await page.getByRole('link', { name: 'Importer un tableur' }).click();
    const workbook = await buildXlsx([
      { name: 'Notes', rows: [['Rien à importer ici']] },
      {
        name: 'Suivi',
        rows: [
          ['Date', 'Humeur', 'Poids', 'Sommeil'],
          [{ day: 45658 }, 4, 70.400000000000006, '7:30'],
          ['02/01/2025', null, null, 8],
          ['février 2025', 5, 69.9, 7],
          ['plus tard', 3, null, null],
        ],
      },
    ]);
    await page.getByLabel('Fichier du tableur').setInputFiles({ name: 'suivi.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(workbook) });
    await page.getByRole('combobox', { name: 'Feuille' }).selectOption({ label: 'Suivi' });
    await expect(page.getByRole('radio', { name: 'Une ligne par date' })).toBeChecked();
    await expect(page.getByRole('table', { name: 'Les premières lignes de Suivi' }).getByRole('cell', { name: '70.4' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Sommeil (D)' })).toHaveValue('3');
    await expect(page.getByText('5 nouvelles valeurs · 1 déjà enregistrée · 2 refusées :')).toBeVisible();
    await expect(page.getByText('B5 · Humeur : sa date ne peut pas être lue.')).toBeVisible();
    await expect(page.getByText('D4 · Sommeil : sa date ne dit pas de quelle période il s’agit (un mois pour un indicateur quotidien, par exemple).')).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Importer 5 valeurs' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'importées' })).toHaveText('5 valeurs importées.');
    await expect.poll(() => valuesOf(app, 1)).toEqual([['2025-01', 4], ['2025-02', 5]]);
    await expect.poll(() => valuesOf(app, 2)).toEqual([['2025-01', 70.4], ['2025-02', 69.9]]);
    await expect.poll(() => valuesOf(app, 3)).toEqual([['2025-01-01', 7.5], ['2025-01-02', 8]]);
  });

  test('reads a value per row from a CSV with semicolons, matches a name by hand and refuses another file, in Spanish', async ({ page }) => {
    const app = await openImport(page, 'es');
    await page.goto('/life/import');
    await page.getByLabel('Archivo de la hoja de cálculo').setInputFiles({ name: 'datos.ods', mimeType: 'application/vnd.oasis.opendocument.spreadsheet', buffer: Buffer.from('x') });
    await expect(page.getByRole('alert')).toHaveText('Este archivo no es un archivo CSV ni Excel (.xlsx). Guárdalo antes en uno de esos formatos desde tu hoja de cálculo.');

    const csv = ['fecha;indicador;valor', '2025-03;Ánimo;4', '2025-04;Ánimo;5', '2025-03;Kilos;72,5', '2025-04;kilos;72', '2025-04;Ánimo;3'].join('\r\n');
    await page.getByLabel('Archivo de la hoja de cálculo').setInputFiles({ name: 'datos.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await expect(page.getByRole('radio', { name: 'Un valor por fila' })).toBeChecked();
    await expect(page.getByRole('combobox', { name: 'Kilos (B4)' })).toHaveValue('');
    await expect(page.getByText('2 valores nuevos · 2 dejados fuera · 1 rechazado:')).toBeVisible();
    await expect(page.getByText('C3 · Ánimo, abril de 2025: aparece de nuevo más adelante: se importa el último.')).toBeVisible();
    await page.getByRole('combobox', { name: 'Kilos (B4)' }).selectOption({ label: 'Peso' });
    await expect(page.getByText('4 valores nuevos · 1 rechazado:')).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Importar 4 valores' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'importados' })).toHaveText('4 valores importados.');
    await expect.poll(() => valuesOf(app, 1)).toEqual([['2025-01', 4], ['2025-03', 4], ['2025-04', 3]]);
    await expect.poll(() => valuesOf(app, 2)).toEqual([['2025-03', 72.5], ['2025-04', 72]]);
  });
});
