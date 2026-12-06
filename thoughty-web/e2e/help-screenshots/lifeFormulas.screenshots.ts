import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking slice 9 (`npm run help:screenshots`): a savings rate typed in the
 * formula editor with the area's metrics listed and its preview, and the grids with its values worked out, on the demo's
 * day (14 May 2026).
 */

const WORDS = {
  en: { area: 'Finances', income: 'Income', savings: 'Savings', rate: 'Savings rate', add: 'Add a metric', type: 'Calculated (formula)', name: 'Name', unit: 'Unit', formula: 'Formula' },
  fr: { area: 'Finances', income: 'Revenus', savings: 'Épargne', rate: 'Taux d’épargne', add: 'Ajouter un indicateur', type: 'Calculé (formule)', name: 'Nom', unit: 'Unité', formula: 'Formule' },
  es: { area: 'Finanzas', income: 'Ingresos', savings: 'Ahorro', rate: 'Tasa de ahorro', add: 'Añadir un indicador', type: 'Calculado (fórmula)', name: 'Nombre', unit: 'Unidad', formula: 'Fórmula' },
} as const;

const at = '2026-01-05T09:00:00.000Z';
const INCOME = [1900, 2100, 2000, 2000, 2400];
const SAVINGS = [300, 300, 350, 350, 440];

/** Finances: Income and Savings each month from January to May, and (for the grids) the savings rate worked out from them. */
function life(language: DemoLanguage, withRate: boolean): MockLifeOptions {
  const words = WORDS[language];
  const money = { areaId: 1, subAreaId: null, helpText: null, type: 'number' as const, frequency: 'month' as const, direction: 'higher' as const, minValue: null, maxValue: null, unit: language === 'en' ? '$' : '€', labels: [], archived: false, startsOn: '2026-01-01' };
  const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05'];
  return {
    areas: [{ id: 1, name: words.area, icon: '💶', color: '#E9C46A', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [
      { ...money, id: 1, name: words.income, position: 0 },
      { ...money, id: 2, name: words.savings, position: 1 },
      ...(withRate ? [{ ...money, id: 3, name: words.rate, type: 'formula' as const, unit: '%', position: 2, checkIn: false, formula: 'ratio({2}, {1}) * 100' }] : []),
    ],
    values: months.flatMap((period, index) => [
      { metricId: 1, period, value: INCOME[index]!, text: null, notApplicable: false },
      { metricId: 2, period, value: SAVINGS[index]!, text: null, notApplicable: false },
    ]),
  };
}

const SHOTS: Record<string, Shot> = {
  'life-tracking-formula': async (page, language) => {
    const words = WORDS[language];
    await openDemo(page, language, '/life/1', { config: { lifeTracking: true }, life: life(language, false) });
    await page.getByRole('button', { name: words.add }).click();
    const form = page.getByRole('group', { name: words.add });
    await form.getByRole('textbox', { name: words.name, exact: true }).fill(words.rate);
    await form.getByRole('combobox', { name: { en: 'Type', fr: 'Type', es: 'Tipo' }[language] }).selectOption({ label: words.type });
    await form.getByRole('textbox', { name: words.unit }).fill('%');
    const formula = form.getByRole('combobox', { name: words.formula });
    await formula.fill(`ratio([${words.savings}], [${words.income}]) * 100`);
    // The caret back inside the second name, so the list offers the metrics that match it
    for (let step = 0; step < words.income.length - 3 + 8; step += 1) await formula.press('ArrowLeft');
    await expect(form.getByRole('listbox')).toBeVisible();
    await expect(form.locator('.life-formula-preview-list li')).toHaveCount(4);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-formula', [form], { padding: 12 });
  },
  'life-tracking-calculated': async (page, language) => {
    await openDemo(page, language, '/life/1', { config: { lifeTracking: true }, life: life(language, true) });
    const blocks = page.locator('.life-grid-block');
    await expect(blocks).toHaveCount(3);
    await expect(blocks.nth(2).locator('td.life-grid-counted.life-heat')).toHaveCount(5);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-calculated', [blocks.nth(0), blocks.nth(1), blocks.nth(2)], { padding: 12 });
  },
};

describeShots(SHOTS);
