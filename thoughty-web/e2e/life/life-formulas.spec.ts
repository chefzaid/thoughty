import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 9 (ADR 0031): formula metrics typed with the editor's suggestions from the keyboard, previewed,
 * calculated in the grids as values change, checked as they are typed, kept from loops, and a template's formula with
 * the metrics it reads, in English, French and Spanish, with the privacy blur and axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const NAMES = {
  en: { area: 'Finances', income: 'Income', savings: 'Savings', accounts: 'Accounts' },
  fr: { area: 'Finances', income: 'Revenus', savings: 'Épargne', accounts: 'Comptes' },
  es: { area: 'Finanzas', income: 'Ingresos', savings: 'Ahorro', accounts: 'Cuentas' },
} as const;

/** Finances: Income, Savings and Accounts each month from January to May, and in French two formulas reading each other in turn. */
function life(language: Language): MockLifeOptions {
  const names = NAMES[language];
  const number = { areaId: 1, subAreaId: null, helpText: null, type: 'number' as const, frequency: 'month' as const, direction: 'higher' as const, minValue: null, maxValue: null, unit: '€', labels: [], archived: false };
  const formula = { ...number, type: 'formula' as const, unit: null, checkIn: false };
  const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05'];
  return {
    areas: [{ id: 1, name: names.area, icon: '💶', color: '#E9C46A', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [
      { ...number, id: 1, name: names.income, position: 0 },
      { ...number, id: 2, name: names.savings, position: 1 },
      { ...number, id: 3, name: names.accounts, position: 2 },
      ...(language === 'fr' ? [
        { ...formula, id: 10, name: 'Double', position: 3, formula: '{1} * 2' },
        { ...formula, id: 11, name: 'Moitié', position: 4, formula: '{10} / 2' },
      ] : []),
    ],
    values: months.flatMap((period, index) => [
      { metricId: 1, period, value: 2000, text: null, notApplicable: false },
      { metricId: 2, period, value: 300 - index * 50, text: null, notApplicable: false },
      { metricId: 3, period, value: 5000 + index * 100, text: null, notApplicable: false },
    ]),
  };
}

async function openLife(page: Page, language: Language, path: string, options: MockLifeOptions = life(language)) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, {
    startAuthenticated: true,
    config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true },
    life: options,
  });
  await page.goto(path);
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking formulas', () => {
  test('adds a savings rate from the keyboard, previews it, recalculates it as values change and keeps what it reads, in English', async ({ page }) => {
    const app = await openLife(page, 'en', '/life/1');
    await page.getByRole('button', { name: 'Add a metric' }).click();
    const form = page.getByRole('group', { name: 'Add a metric' });
    await form.getByRole('textbox', { name: 'Name' }).fill('Savings rate');
    await form.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Calculated (formula)' });
    await expect(form.getByText('A calculated metric works its values out from the others: the check-in does not ask for it.')).toBeVisible();
    await form.getByRole('textbox', { name: 'Unit' }).fill('%');

    const formula = form.getByRole('combobox', { name: 'Formula' });
    await formula.pressSequentially('rat');
    await expect(form.getByRole('option', { name: /ratio\( \)/ })).toHaveAttribute('aria-selected', 'true');
    await formula.press('Enter');
    await formula.pressSequentially('[');
    const list = form.getByRole('listbox', { name: 'Metrics and functions' });
    await expect(list.getByRole('option')).toHaveText(['Income', 'Savings', 'Accounts']);
    await expectAccessible(page);
    await formula.press('ArrowDown');
    await formula.press('Enter');
    await formula.pressSequentially(', [inc');
    await formula.press('Tab');
    await formula.pressSequentially(') * 100');
    await expect(formula).toHaveValue('ratio([Savings], [Income]) * 100');
    await expect(form.getByText('May 2026: 5 %')).toBeVisible();
    await expect(form.getByText(/^January 2026/)).toHaveCount(0);
    await form.getByText('Functions', { exact: true }).click();
    await expect(form.getByText('The latest value of the period: a balance at the end of the year.')).toBeVisible();
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Add metric' }).click();

    await expect.poll(() => app.state.life.metrics.find((metric) => metric.name === 'Savings rate'))
      .toMatchObject({ type: 'formula', unit: '%', formula: 'ratio({2}, {1}) * 100', checkIn: false });
    const rate = page.getByRole('table', { name: 'Savings rate (%)' });
    await expect(rate.getByText('Savings rate, May 2026: 5, calculated.')).toBeAttached();
    await expect(rate.getByText('Savings rate, June 2026: no value, calculated from other metrics.')).toBeAttached();
    await expect(rate.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByText('Calculated: ratio([Savings], [Income]) * 100')).toBeVisible();

    // A value changed is calculated again at once
    const may = page.getByRole('textbox', { name: 'Savings, May 2026' });
    await may.fill('500');
    await may.press('Tab');
    await expect(rate.getByText('Savings rate, May 2026: 25, calculated.')).toBeAttached();
    await page.getByRole('button', { name: 'Blur entry text' }).click();
    await expect(rate.locator('td.life-grid-counted .privacy-text').first()).toHaveCSS('filter', /blur/);
    await expectAccessible(page);

    // Income is read by the formula: it stays
    await page.getByRole('button', { name: 'Delete Income' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'A calculated metric reads this one' })).toHaveText('A calculated metric reads this one: change its formula first.');
    expect(app.state.life.metrics.map((metric) => metric.name)).toContain('Income');
  });

  test('says what is wrong as a formula is typed, reads a monthly balance in a yearly formula and refuses a loop, in French', async ({ page }) => {
    const app = await openLife(page, 'fr', '/life/1');
    await page.getByRole('button', { name: 'Ajouter un indicateur' }).click();
    const form = page.getByRole('group', { name: 'Ajouter un indicateur' });
    await form.getByRole('textbox', { name: 'Nom' }).fill('Patrimoine');
    await form.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Calculé (formule)' });
    await form.getByRole('combobox', { name: 'Suivi' }).selectOption('year');
    const formula = form.getByRole('combobox', { name: 'Formule' });
    await formula.fill('[Comptes] * 2');
    await expect(form.getByText('Comptes est suivi plus souvent que la formule : lisez-le dans sum, average, min, max, count ou last, ou donnez-lui une synthèse. (caractère 1)')).toBeVisible();
    await expect(formula).toHaveAttribute('aria-invalid', 'true');
    await expectAccessible(page);
    await formula.fill('last([Comptes]) + [Inconnu]');
    await expect(form.getByText('Aucun indicateur ne s’appelle « Inconnu » : nommez celui d’un autre domaine après son domaine, comme [Finances › Épargne]. (caractère 19)')).toBeVisible();
    await formula.fill('last([Comptes])');
    await formula.press('Escape');
    await expect(form.getByText('2026 : 5400')).toBeVisible();
    await form.getByRole('button', { name: 'Ajouter l’indicateur' }).click();
    await expect.poll(() => app.state.life.metrics.find((metric) => metric.name === 'Patrimoine')).toMatchObject({ formula: 'last({3})', frequency: 'year' });
    await expect(page.getByRole('table', { name: 'Indicateurs annuels' }).getByText('Patrimoine, 2026 : 5400, calculé.')).toBeAttached();

    // Double reads Income; Half reads Double: Double cannot read Half
    await page.getByRole('button', { name: 'Modifier Double' }).click();
    const edit = page.getByRole('group', { name: 'Modifier Double' });
    const own = edit.getByRole('combobox', { name: 'Formule' });
    await expect(own).toHaveValue('[Revenus] * 2');
    await own.fill('[Moitié] + 1');
    await expect(edit.getByText('Cette formule se lirait elle-même à travers Moitié.')).toBeVisible();
    await edit.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(own).toBeFocused();
    expect(app.state.life.metrics.find((metric) => metric.name === 'Double')?.formula).toBe('{1} * 2');
    await expectAccessible(page);
  });

  test('chooses a template’s savings rate with what it reads, and shows it calculated, in Spanish', async ({ page }) => {
    const app = await openLife(page, 'es', '/life', {});
    await page.getByRole('radio', { name: /Finanzas: lo básico/ }).check();
    await page.getByRole('button', { name: 'Siguiente: elegir los indicadores' }).click();
    const finances = page.getByRole('group', { name: 'Finanzas' });
    const rate = finances.getByRole('checkbox', { name: /Tasa de ahorro/ });
    await expect(rate).toBeChecked();
    await expect(finances.getByText('= ratio([Ahorro], [Ingresos]) * 100')).toBeVisible();
    // Leaving out what it reads leaves it out; choosing it again brings it back
    await finances.getByRole('checkbox', { name: /^Ahorro Número/ }).uncheck();
    await expect(rate).not.toBeChecked();
    await rate.check();
    await expect(finances.getByRole('checkbox', { name: /^Ahorro Número/ })).toBeChecked();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Empezar el seguimiento' }).click();

    await expect.poll(() => app.state.life.metrics.map((metric) => [metric.name, metric.type])).toEqual([
      ['Ingresos', 'number'], ['Gastos', 'number'], ['Ahorro', 'number'], ['Tasa de ahorro', 'formula'],
    ]);
    const [ingresos, , ahorro, tasa] = app.state.life.metrics;
    expect(tasa).toMatchObject({ formula: `ratio({${ahorro!.id}}, {${ingresos!.id}}) * 100`, checkIn: false, unit: '%' });
    await page.getByRole('region', { name: 'Ámbitos' }).getByRole('link', { name: 'Finanzas' }).click();
    const income = page.getByRole('textbox', { name: 'Ingresos, mayo 2026' });
    await income.fill('2000');
    await income.press('Tab');
    const savings = page.getByRole('textbox', { name: 'Ahorro, mayo 2026' });
    await savings.fill('500');
    await savings.press('Tab');
    await expect(page.getByRole('table', { name: 'Tasa de ahorro (%)' }).getByText('Tasa de ahorro, mayo 2026: 25, calculado.')).toBeAttached();
    await expectAccessible(page);
  });
});
