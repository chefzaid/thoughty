import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 10: a daily metric rolled up into months and years and read bare by a formula of another area, a
 * yearly expense fed by another area's log, and what keeps them, in English, French and Spanish, with axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const NAMES = {
  en: { health: 'Health', finances: 'Finances', travels: 'Travels', steps: 'Steps', savings: 'Savings', spent: 'Travels', log: 'Trips', cost: 'Expenses' },
  fr: { health: 'Santé', finances: 'Finances', travels: 'Voyages', steps: 'Pas', savings: 'Épargne', spent: 'Voyages', log: 'Séjours', cost: 'Dépenses' },
  es: { health: 'Salud', finances: 'Finanzas', travels: 'Viajes', steps: 'Pasos', savings: 'Ahorro', spent: 'Viajes', log: 'Escapadas', cost: 'Gastos' },
} as const;

/**
 * Health with daily Steps (rolling up by their sum when `rolled`), Finances with monthly Savings, and Travels with a
 * Trips log: two trips done in 2025, one planned. `extra` adds metrics.
 */
function life(language: Language, rolled: boolean, extra: NonNullable<MockLifeOptions['metrics']> = []): MockLifeOptions {
  const names = NAMES[language];
  const area = (id: number, name: string) => ({ id, name, icon: null, color: null, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  const number = { subAreaId: null, helpText: null, type: 'number' as const, direction: 'higher' as const, minValue: null, maxValue: null, unit: null, labels: [], archived: false };
  const days = ['2026-03-02', '2026-03-03', '2026-03-30', '2026-04-01'];
  return {
    areas: [area(1, names.health), area(2, names.finances), area(3, names.travels)],
    metrics: [
      { ...number, id: 1, areaId: 1, name: names.steps, frequency: 'day', position: 0, rollup: rolled ? 'sum' : null },
      { ...number, id: 2, areaId: 2, name: names.savings, frequency: 'month', position: 0, unit: '€' },
      ...extra,
    ],
    values: [
      ...days.map((period, index) => ({ metricId: 1, period, value: 4000 + index * 1000, text: null, notApplicable: false })),
      { metricId: 2, period: '2026-03', value: 330, text: null, notApplicable: false },
      { metricId: 2, period: '2026-04', value: 70, text: null, notApplicable: false },
    ],
    logs: [{ id: 4, areaId: 3, name: names.log, icon: null, position: 0, archived: false }],
    logFields: [{ id: 34, logId: 4, name: names.cost, type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [], position: 0 }],
    logItems: [['2025-04-18', 640, 'done'], ['2025-09-02', 1380, 'done'], ['2026-07-01', 900, 'planned']].map(([occurredOn, cost, status], index) => ({
      id: 120 + index, logId: 4, title: `${names.log} ${index + 1}`, status: status as 'done' | 'planned', occurredOn: occurredOn as string, endedOn: null,
      createdAt: at, updatedAt: at, values: [{ fieldId: 34, value: cost as number, text: null, date: null }],
    })),
  };
}

async function openLife(page: Page, language: Language, path: string, options: MockLifeOptions) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true }, life: options });
  await page.goto(path);
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking roll-ups, log metrics and formulas across areas', () => {
  test('rolls daily steps up by month and year, and reads them bare with another area’s savings in a formula, in English', async ({ page }) => {
    const app = await openLife(page, 'en', '/life/1', life('en', false));
    await page.getByRole('button', { name: 'Edit Steps' }).click();
    const form = page.getByRole('group', { name: 'Edit Steps' });
    await form.getByRole('combobox', { name: 'Roll-up into months and years' }).selectOption({ label: 'Sum' });
    await expect(form.getByText(/Each month and year then shows the roll-up/)).toBeVisible();
    await form.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => app.state.life.metrics.find((metric) => metric.id === 1)?.rollup).toBe('sum');

    const monthly = page.getByRole('table', { name: 'Steps: sum by month' });
    await expect(monthly.getByText('Steps: sum by month, March 2026: 15000, rolled up.')).toBeAttached();
    await expect(monthly.getByText('Steps: sum by month, April 2026: 7000, rolled up.')).toBeAttached();
    await expect(monthly.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('table', { name: 'Yearly metrics' }).getByText('Steps: sum by year, 2026: 22000, rolled up.')).toBeAttached();
    await expectAccessible(page);

    // A monthly formula reads the steps bare, through their roll-up, and another area's savings by its area's name
    await page.getByRole('button', { name: 'Add a metric' }).click();
    const add = page.getByRole('group', { name: 'Add a metric' });
    await add.getByRole('textbox', { name: 'Name' }).fill('Saved per 1000 steps');
    await add.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Calculated (formula)' });
    const formula = add.getByRole('combobox', { name: 'Formula' });
    await formula.pressSequentially('[sav');
    await expect(add.getByRole('listbox', { name: 'Metrics and functions' }).getByRole('option')).toHaveText(['Finances › Savings']);
    await formula.press('Enter');
    await formula.pressSequentially(' / [Steps] * 1000');
    await expect(add.getByText('March 2026: 22')).toBeVisible();
    await add.getByRole('button', { name: 'Add metric' }).click();
    await expect.poll(() => app.state.life.metrics.find((metric) => metric.name === 'Saved per 1000 steps')?.formula).toBe('{2} / {1} * 1000');
    const calculated = page.getByRole('table', { name: 'Saved per 1000 steps' });
    await expect(calculated.getByText('Saved per 1000 steps, April 2026: 10, calculated.')).toBeAttached();
    await expect(page.getByText('Calculated: [Finances › Savings] / [Steps] * 1000')).toBeVisible();

    // The roll-up the formula reads, and the area holding the savings, stay while it reads them
    await page.getByRole('button', { name: 'Edit Steps' }).click();
    const edit = page.getByRole('group', { name: 'Edit Steps' });
    await edit.getByRole('combobox', { name: 'Roll-up into months and years' }).selectOption({ label: 'None' });
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(edit.getByRole('alert')).toHaveText('A calculated metric reads this one: change its formula first.');
  });

  test('feeds a yearly expense of Finances from the Trips log of Travels, and keeps the log while it does, in French', async ({ page }) => {
    const app = await openLife(page, 'fr', '/life/2', life('fr', false));
    await page.getByRole('button', { name: 'Ajouter un indicateur' }).click();
    const form = page.getByRole('group', { name: 'Ajouter un indicateur' });
    await form.getByRole('textbox', { name: 'Nom' }).fill('Voyages');
    await form.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Alimenté par un carnet' });
    await form.getByRole('combobox', { name: 'Suivi' }).selectOption({ label: 'Annuel' });
    await expect(form.getByText('Un indicateur alimenté par un carnet s’additionne lui-même : le point ne le demande pas.')).toBeVisible();
    await form.getByRole('button', { name: 'Ajouter l’indicateur' }).click();
    await expect(form.getByRole('alert')).toHaveText('Choisissez le carnet qui alimente cet indicateur.');
    await form.getByRole('combobox', { name: 'Carnet' }).selectOption({ label: 'Voyages › Séjours' });
    await form.getByRole('combobox', { name: 'Pour chaque période' }).selectOption({ label: 'Additionner Dépenses' });
    await form.getByRole('textbox', { name: 'Unité' }).fill('€');
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Ajouter l’indicateur' }).click();
    await expect.poll(() => app.state.life.metrics.find((metric) => metric.name === 'Voyages')).toMatchObject({ type: 'log', logId: 4, logFieldId: 34, checkIn: false });

    const yearly = page.getByRole('table', { name: 'Indicateurs annuels' });
    await expect(yearly.getByText('Voyages, 2025 : 2020, additionné depuis le carnet.')).toBeAttached();
    await expect(page.getByText('Depuis Voyages › Séjours : somme de Dépenses').first()).toBeVisible();
    // A year without a trip done takes a value typed by hand
    const typed = yearly.getByRole('textbox', { name: 'Voyages, 2026' });
    await typed.fill('75,5');
    await typed.press('Enter');
    await expect.poll(() => app.state.life.values.find((value) => value.period === '2026' && value.metricId > 2)?.value).toBe(75.5);
    await expectAccessible(page);

    // Travels keeps its log while Finances reads it
    await page.goto('/life');
    await page.getByRole('button', { name: 'Supprimer Voyages' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).click();
    await expect(page.getByRole('alert')).toHaveText('Un indicateur est alimenté par ce carnet ou ce champ : changez d’abord cet indicateur.');
    expect(app.state.life.areas.map((area) => area.name)).toContain('Voyages');
  });

  test('shows a weekly roll-up, a formula of another area reading it and a fed expense, in Spanish', async ({ page }) => {
    const formula = { subAreaId: null, helpText: null, type: 'formula' as const, frequency: 'month' as const, direction: 'higher' as const, minValue: null, maxValue: null, unit: null, labels: [], archived: false, checkIn: false };
    await openLife(page, 'es', '/life/2', life('es', true, [
      { ...formula, id: 5, areaId: 2, name: 'Pasos en miles', position: 1, formula: '{1} / 1000' },
      { ...formula, id: 6, areaId: 2, name: 'Viajes', type: 'log', frequency: 'year', unit: '€', position: 2, logId: 4, logFieldId: null, formula: null },
    ]));
    const calculated = page.getByRole('table', { name: 'Pasos en miles' });
    await expect(calculated.getByText('Pasos en miles, marzo 2026: 15, calculado.')).toBeAttached();
    await expect(page.getByText('Calculado: [Salud › Pasos] / 1000')).toBeVisible();
    const yearly = page.getByRole('table', { name: 'Indicadores anuales' });
    await expect(yearly.getByText('Viajes, 2025: 2, sumado desde el registro.')).toBeAttached();
    await expect(page.getByText('Desde Viajes › Escapadas: sus elementos contados').first()).toBeVisible();
    await expectAccessible(page);

    await page.goto('/life/1');
    await expect(page.getByRole('table', { name: 'Pasos: suma por mes' }).getByText('Pasos: suma por mes, marzo 2026: 15000, resumen.')).toBeAttached();
    await expect(page.getByText('Resumen: suma')).toBeVisible();
    await expectAccessible(page);
  });
});
