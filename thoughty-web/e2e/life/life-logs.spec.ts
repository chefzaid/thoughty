import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking's logs (ADR 0029, slice 6): an area's logs with typed fields, items added in a form checked before it is
 * sent, the table and cards views, the wishlist and a bucket list grouped by region, and the year × month matrix, in
 * English, French and Spanish, with the privacy blur, quiet mode and axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

const WORDS = {
  en: { area: 'Travels', log: 'Trips', country: 'Country', region: 'Region', cost: 'Expenses', europe: 'Europe', asia: 'Asia', currency: '€' },
  fr: { area: 'Voyages', log: 'Séjours', country: 'Pays', region: 'Région', cost: 'Dépenses', europe: 'Europe', asia: 'Asie', currency: '€' },
  es: { area: 'Viajes', log: 'Escapadas', country: 'País', region: 'Región', cost: 'Gastos', europe: 'Europa', asia: 'Asia', currency: '€' },
} as const;
type Language = keyof typeof WORDS;

/** A Travels area with a Trips log: two trips in 2024 and 2025, and a wish for Japan. */
function life(language: Language): MockLifeOptions {
  const words = WORDS[language];
  const value = (fieldId: number, fields: { value?: number; text?: string }) => ({ fieldId, value: fields.value ?? null, text: fields.text ?? null, date: null });
  return {
    areas: [{ id: 1, name: words.area, icon: '✈️', color: '#3A86FF', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    logs: [{ id: 4, areaId: 1, name: words.log, icon: '🧳', position: 0, archived: false }],
    logFields: [
      { id: 31, logId: 4, name: words.country, type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0 },
      { id: 32, logId: 4, name: words.region, type: 'choice', minValue: null, maxValue: null, unit: null, labels: [{ value: 1, label: words.europe }, { value: 2, label: words.asia }], position: 1 },
      { id: 33, logId: 4, name: words.cost, type: 'money', minValue: 0, maxValue: null, unit: words.currency, labels: [], position: 2 },
    ],
    logItems: [
      { id: 120, logId: 4, title: 'Lisbon', status: 'done', occurredOn: '2024-05-10', endedOn: '2024-05-14', createdAt: at, updatedAt: at, values: [value(31, { text: 'Portugal' }), value(32, { value: 1 }), value(33, { value: 640 })] },
      { id: 121, logId: 4, title: 'Seville', status: 'done', occurredOn: '2025-03-02', endedOn: null, createdAt: at, updatedAt: at, values: [value(32, { value: 1 }), value(33, { value: 300 })] },
      { id: 122, logId: 4, title: 'Kyoto', status: 'wishlist', occurredOn: null, endedOn: null, createdAt: at, updatedAt: at, values: [value(32, { value: 2 })] },
    ],
  };
}

async function openLogs(page: Page, language: Language, config: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: 'dark', lifeTracking: true, ...config }, life: life(language) });
  await page.goto('/life/1');
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking logs', () => {
  test('lists a log’s items, adds one checked first, ticks a wish off, and counts trips by month, in English', async ({ page }) => {
    const app = await openLogs(page, 'en');
    const logs = page.getByRole('region', { name: 'Logs' });
    await expect(logs.getByRole('button', { name: /Trips · 3 items/, pressed: true })).toBeVisible();
    const table = logs.getByRole('table');
    await expect(table.getByRole('row', { name: /Lisbon/ })).toContainText('May 10, 2024 – May 14, 2024');
    await expect(table.getByRole('row', { name: /Lisbon/ })).toContainText('640 €');
    await expectAccessible(page);

    // A new trip: a cost below zero is refused before anything is sent
    await logs.getByRole('button', { name: 'Add an item' }).click();
    const form = page.getByRole('group', { name: 'Add to Trips' });
    await form.getByLabel('Title', { exact: true }).fill('Porto');
    await form.getByLabel('Day it happened or began', { exact: true }).fill('2026-04-03');
    await form.getByLabel('Expenses (€)', { exact: true }).fill('-5');
    await form.getByRole('button', { name: 'Add the item' }).click();
    await expect(form.getByRole('alert')).toHaveText('Expenses: Type 0 or more.');
    await form.getByLabel('Expenses (€)', { exact: true }).fill('210,5');
    await form.getByRole('combobox', { name: 'Region', exact: true }).selectOption({ label: 'Europe' });
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Add the item' }).click();
    await expect(form).toBeHidden();
    await expect(table.getByRole('row', { name: /Porto/ })).toContainText('210.50 €');
    expect(app.state.life.logItems.find((item) => item.title === 'Porto')?.values).toEqual([
      { fieldId: 32, value: 1, text: null, date: null }, { fieldId: 33, value: 210.5, text: null, date: null },
    ]);

    // The bucket list by region, then Kyoto ticked off
    await logs.getByRole('combobox', { name: 'Show', exact: true }).selectOption({ label: 'Wishlist' });
    await logs.getByRole('combobox', { name: 'Group by', exact: true }).selectOption({ label: 'Region' });
    await expect(logs.getByRole('heading', { level: 4 })).toHaveText(['Asia']);
    await logs.getByRole('button', { name: 'Edit Kyoto' }).click();
    const edit = page.getByRole('group', { name: 'Change Kyoto' });
    await edit.getByRole('combobox', { name: 'Status', exact: true }).selectOption({ label: 'Done' });
    await edit.getByLabel('Day it happened or began', { exact: true }).fill('2026-05-20');
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(logs.getByText('No item has this status.')).toBeVisible();

    await logs.getByRole('button', { name: 'Cards' }).click();
    await logs.getByRole('combobox', { name: 'Show', exact: true }).selectOption({ label: 'Everything' });
    await expect(logs.locator('.life-log-card')).toHaveCount(4);
    await expectAccessible(page);

    await logs.getByRole('button', { name: 'By month' }).click();
    const matrix = logs.getByRole('table', { name: 'Trips by month and year' });
    await expect(matrix.getByRole('rowheader')).toHaveText(['2026', '2025', '2024', 'Total', 'Average a year']);
    await expect(matrix.getByRole('row', { name: /^2026/ }).getByRole('cell').last()).toHaveText('2');
    await expect(matrix.getByRole('row', { name: /^Total/ }).getByRole('cell').last()).toHaveText('4');
    await logs.getByRole('combobox', { name: 'Count', exact: true }).selectOption({ label: 'Total of Expenses' });
    await expect(logs.getByRole('table', { name: 'Trips: Expenses by month and year' }).getByRole('row', { name: /^2024/ })).toContainText('640 €');
    await expectAccessible(page);
  });

  test('adds a log and its fields, in French, and keeps its items blurred and its counts quiet', async ({ page }) => {
    const app = await openLogs(page, 'fr', { quietMode: true });
    const logs = page.getByRole('region', { name: 'Carnets' });
    await expect(logs.getByRole('button', { name: 'Séjours', exact: true })).toBeVisible();
    await logs.getByRole('button', { name: 'Nouveau carnet' }).click();
    await logs.getByLabel('Nom', { exact: true }).fill('Livres');
    await logs.getByRole('button', { name: 'Ajouter le carnet' }).click();
    await expect(logs.getByRole('heading', { level: 3, name: /Livres/ })).toBeVisible();
    await expect(logs.getByText('Rien dans ce carnet pour l’instant.')).toBeVisible();

    await logs.getByRole('button', { name: 'Réglages' }).click();
    const field = page.getByRole('group', { name: 'Ajouter un champ' });
    await field.getByLabel('Nom du champ', { exact: true }).fill('Format');
    await field.getByRole('combobox', { name: 'Type', exact: true }).selectOption({ label: 'Choix' });
    await field.getByLabel('Option 1', { exact: true }).fill('Papier');
    await field.getByLabel('Option 2', { exact: true }).fill('Audio');
    await expectAccessible(page);
    await field.getByRole('button', { name: 'Ajouter le champ' }).click();
    await expect(logs.getByText('Choix · Papier · Audio')).toBeVisible();
    expect(app.state.life.logFields.find((item) => item.name === 'Format')?.labels).toEqual([{ value: 1, label: 'Papier' }, { value: 2, label: 'Audio' }]);

    await logs.getByRole('button', { name: 'Séjours', exact: true }).click();
    await expect(logs.getByRole('table').getByText('Lisbon')).toHaveClass(/privacy-text/);
    await page.getByRole('button', { name: 'Flouter le texte des entrées' }).click();
    await expect(logs.getByRole('table').getByText('Lisbon')).toHaveCSS('filter', /blur/);
  });

  test('speaks Spanish: the statuses, the wishlist and the matrix', async ({ page }) => {
    await openLogs(page, 'es', { theme: 'light' });
    const logs = page.getByRole('region', { name: 'Registros' });
    await expect(logs.getByRole('button', { name: /Escapadas · 3 elementos/ })).toBeVisible();
    await expect(logs.getByRole('table').getByRole('row', { name: /Kyoto/ })).toContainText('Deseo');
    await logs.getByRole('button', { name: 'Por mes' }).click();
    await expect(logs.getByRole('table', { name: 'Escapadas por mes y año' }).getByRole('rowheader')).toHaveText(['2026', '2025', '2024', 'Total', 'Media por año']);
    await expectAccessible(page);
  });
});
