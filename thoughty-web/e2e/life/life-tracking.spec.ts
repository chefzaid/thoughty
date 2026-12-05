import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { goToView, navGroupButton } from '../support/navigation';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking (ADR 0029): the Profile switch, the areas of life with their sub-areas and metrics, and the grids
 * where their values are typed, by keyboard, in English, French and Spanish.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

const LIFE: MockLifeOptions = {
  areas: [
    { id: 1, name: 'Health', icon: '🏃', color: '#2A9D8F', description: 'Body and mind', position: 0, archived: false, createdAt: at, updatedAt: at },
    { id: 2, name: 'Work', icon: '💼', color: null, description: null, position: 1, archived: false, createdAt: at, updatedAt: at },
  ],
  subAreas: [{ id: 1, areaId: 1, name: 'Sleep', position: 0 }],
  metrics: [
    {
      id: 1, areaId: 1, subAreaId: null, name: 'Happiness', helpText: null, type: 'rating', frequency: 'month', direction: 'higher',
      minValue: 1, maxValue: 5, unit: null, labels: [{ value: 5, label: 'Excellent' }, { value: 1, label: 'Abysmal' }], position: 0, archived: false,
    },
    {
      id: 2, areaId: 1, subAreaId: 1, name: 'Weight', helpText: 'Each January', type: 'number', frequency: 'year', direction: 'lower',
      minValue: 0, maxValue: null, unit: 'kg', labels: [], position: 1, archived: false,
    },
  ],
  values: [{ metricId: 1, period: '2026-03', value: 4, text: null, notApplicable: false }],
};

async function openLife(page: Page, options: { language?: 'en' | 'fr' | 'es'; theme?: 'dark' | 'light'; life?: MockLifeOptions; tracking?: boolean } = {}) {
  await page.clock.setFixedTime(NOW);
  return setupMockApp(page, {
    startAuthenticated: true,
    config: { language: options.language ?? 'en', theme: options.theme ?? 'dark', lifeTracking: options.tracking ?? true },
    life: options.life ?? LIFE,
  });
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

const cell = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });

test.describe('Life tracking', () => {
  test('is turned on in Profile, then offered under Insights; off, its pages lead to the journal', async ({ page }) => {
    const { state } = await openLife(page, { tracking: false });
    await page.goto('/life');
    await expect(page).toHaveURL(/\/journal(\?|$)/);
    await navGroupButton(page, 'Insights').click();
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Life tracking', exact: true })).toHaveCount(0);
    await navGroupButton(page, 'Insights').click();

    await page.goto('/profile');
    const toggle = page.getByRole('switch', { name: 'Life tracking' });
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await toggle.click();
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect.poll(() => state.config.lifeTracking).toBe(true);

    await goToView(page, 'Life tracking');
    await expect(page).toHaveURL(/\/life$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Life tracking' })).toBeVisible();
    await expect(navGroupButton(page, 'Insights')).toHaveClass(/\bactive\b/);
  });

  test('is hidden, Profile switch included, while the server has it off', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, config: { lifeTracking: true }, featureFlags: { lifeErp: false }, life: LIFE });
    await page.goto('/profile');
    await expect(page.getByRole('switch', { name: 'Quiet mode' })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Life tracking' })).toHaveCount(0);
    await page.goto('/life/1');
    await expect(page).toHaveURL(/\/journal(\?|$)/);
    await navGroupButton(page, 'Insights').click();
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Life tracking', exact: true })).toHaveCount(0);
    expect(state.featureDisabledRequests).toEqual([]);
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`${theme}: adds, edits, moves, archives and deletes areas, with no accessibility violations`, async ({ page }) => {
      const { state } = await openLife(page, { theme });
      await page.goto('/life');
      const areas = page.getByRole('region', { name: 'Areas' });
      await expect(areas.getByRole('link')).toHaveText(['Health', 'Work']);
      await expect(areas.getByText('Body and mind')).toHaveClass(/privacy-text/);
      await expectAccessible(page);

      await page.getByRole('button', { name: 'Add an area' }).click();
      await page.getByLabel('Name').fill('Friends');
      await page.getByLabel('Emoji').fill('🫂');
      await page.getByLabel('Description').fill('The people I love');
      await expectAccessible(page);
      await page.getByRole('button', { name: 'Add area' }).click();
      await expect(areas.getByRole('link')).toHaveText(['Health', 'Work', 'Friends']);

      // Up with the keyboard, keeping the focus on the handle
      const handle = page.getByRole('button', { name: 'Move Friends' });
      await handle.focus();
      await page.keyboard.press('ArrowUp');
      await expect(areas.getByRole('link')).toHaveText(['Health', 'Friends', 'Work']);
      await expect(page.getByRole('button', { name: 'Move Friends' })).toBeFocused();
      // Down by dragging
      await areas.getByRole('listitem').filter({ hasText: 'Health' }).dragTo(areas.getByRole('listitem').filter({ hasText: 'Work' }));
      await expect(areas.getByRole('link')).toHaveText(['Friends', 'Work', 'Health']);
      expect(state.life.areas.find((area) => area.name === 'Health')?.position).toBe(2);

      await page.getByRole('button', { name: 'Edit Work' }).click();
      await page.getByLabel('Name').fill('Career');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(areas.getByRole('link', { name: 'Career' })).toBeVisible();

      await page.getByRole('button', { name: 'Archive Career' }).click();
      const archived = page.getByRole('region', { name: 'Archived areas' });
      await expect(archived.getByRole('link', { name: 'Career' })).toBeVisible();
      await expectAccessible(page);

      await archived.getByRole('button', { name: 'Delete Career' }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click();
      await expect(archived).toHaveCount(0);
      expect(state.life.areas.map((area) => area.name)).toEqual(['Health', 'Friends']);
    });
  }

  test('sets up metrics and fills the grid with the keyboard, keeping no data, zero and not applicable apart', async ({ page }) => {
    const { state } = await openLife(page);
    await page.goto('/life');
    await page.getByRole('link', { name: 'Health' }).click();
    await expect(page).toHaveURL(/\/life\/1$/);
    await expect(page.getByRole('heading', { level: 1, name: /Health/ })).toBeVisible();

    // A new monthly rating, from 1 to 3
    await page.getByRole('button', { name: 'Add a metric' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Energy');
    await page.getByLabel('Highest score').fill('3');
    await page.getByLabel('Label for 3').fill('Full');
    await page.getByRole('button', { name: 'Add metric' }).click();
    await expect(page.getByRole('table', { name: 'Energy', exact: true })).toBeVisible();
    expect(state.life.metrics.find((metric) => metric.name === 'Energy')).toMatchObject({ minValue: 1, maxValue: 3, labels: [{ value: 3, label: 'Full' }] });

    const happiness = page.getByRole('table', { name: 'Happiness', exact: true });
    await expect(happiness.getByRole('rowheader')).toHaveText(['2024', '2025', '2026']);
    await expect(cell(page, 'Happiness, March 2026')).toHaveValue('4');
    await expectAccessible(page);

    // Into the grid with Tab, then around it with the arrow keys
    await page.getByRole('button', { name: 'Show 2023' }).focus();
    await page.keyboard.press('Tab');
    await expect(cell(page, 'Happiness, January 2024')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await expect(cell(page, 'Happiness, February 2026')).toBeFocused();
    await page.keyboard.type('5');
    await page.keyboard.press('ArrowRight');
    await expect(cell(page, 'Happiness, March 2026')).toBeFocused();
    await expect.poll(() => state.life.values.find((value) => value.period === '2026-02')).toMatchObject({ value: 5, notApplicable: false });
    await expect(cell(page, 'Happiness, February 2026')).toHaveAttribute('title', 'Excellent');

    // Emptied, the month has no data; n/a says it does not apply
    await page.keyboard.press('Backspace');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => state.life.values.some((value) => value.metricId === 1 && value.period === '2026-03')).toBe(false);
    await page.keyboard.type('n/a');
    await page.keyboard.press('Enter');
    await expect.poll(() => state.life.values.find((value) => value.period === '2026-04')).toMatchObject({ value: null, notApplicable: true });

    // A value off the scale stays, marked, with why
    await cell(page, 'Happiness, May 2026').click();
    await page.keyboard.type('9');
    await page.keyboard.press('Enter');
    const error = page.getByText('Happiness, May 2026: Type a whole number from 1 to 5.');
    await expect(error).toBeVisible();
    await expect(cell(page, 'Happiness, May 2026')).toHaveAttribute('aria-invalid', 'true');
    await expectAccessible(page);
    await page.keyboard.press('Escape');
    await expect(cell(page, 'Happiness, May 2026')).toHaveValue('');
    await expect(error).toHaveCount(0);

    // A yearly number: zero is a value
    await cell(page, 'Weight, 2025').click();
    await page.keyboard.type('0');
    await page.keyboard.press('Enter');
    await expect.poll(() => state.life.values.find((value) => value.metricId === 2)).toMatchObject({ period: '2025', value: 0 });

    // An earlier year on demand
    await page.getByRole('button', { name: 'Show 2023' }).click();
    await expect(happiness.getByRole('rowheader')).toHaveText(['2023', '2024', '2025', '2026']);
  });

  test('changes, moves, archives and deletes metrics and sub-areas', async ({ page }) => {
    const { state } = await openLife(page, { theme: 'light' });
    await page.goto('/life/1');
    const metrics = page.getByRole('region', { name: 'Metrics' });
    await expect(metrics.getByRole('heading', { name: 'Sleep' })).toBeVisible();

    // A metric with values keeps its type and frequency
    await metrics.getByRole('button', { name: 'Edit Happiness' }).click();
    await expect(page.getByLabel('Type')).toBeDisabled();
    await page.getByLabel('Better when').selectOption('neutral');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(metrics.getByText('Rating 1–5 · Monthly · Neither is better')).toBeVisible();

    await metrics.getByRole('button', { name: 'Archive Happiness' }).click();
    await expect(page.getByRole('table', { name: 'Happiness', exact: true })).toHaveCount(0);
    await expect(metrics.getByRole('heading', { name: 'Archived metrics' })).toBeVisible();
    await metrics.getByRole('button', { name: 'Restore Happiness' }).click();
    await expect(cell(page, 'Happiness, March 2026')).toHaveValue('4');

    const subAreas = page.getByRole('region', { name: 'Sub-areas' });
    await subAreas.getByLabel('Sub-area name').fill('Food');
    await subAreas.getByRole('button', { name: 'Add sub-area' }).click();
    await expect(subAreas.getByText('Food')).toBeVisible();
    await subAreas.getByRole('button', { name: 'Delete Sleep' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(metrics.getByRole('heading', { name: 'Sleep' })).toHaveCount(0);
    expect(state.life.metrics.find((metric) => metric.name === 'Weight')?.subAreaId).toBeNull();
    await expectAccessible(page);

    await metrics.getByRole('button', { name: 'Delete Weight' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByRole('table', { name: 'Yearly metrics' })).toHaveCount(0);
  });

  test('speaks French, decimals with a comma and s.o. for not applicable', async ({ page }) => {
    const { state } = await openLife(page, { language: 'fr' });
    await page.goto('/journal');
    await goToView(page, 'Suivi de vie', 'fr');
    await expect(page.getByRole('heading', { level: 1, name: 'Suivi de vie' })).toBeVisible();
    await expect(page.getByText('2 indicateurs')).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('link', { name: 'Health' }).click();
    await expect(page.getByRole('table', { name: 'Indicateurs annuels' })).toBeVisible();
    await cell(page, 'Weight, 2026').click();
    await page.keyboard.type('72,5');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await expect.poll(() => state.life.values.find((value) => value.metricId === 2)).toMatchObject({ period: '2026', value: 72.5 });
    await expect(cell(page, 'Weight, 2026')).toHaveValue('72,5');
    await cell(page, 'Happiness, juin 2026').click();
    await page.keyboard.type('s.o.');
    await page.keyboard.press('Enter');
    await expect(cell(page, 'Happiness, juin 2026')).toHaveValue('s.o.');
    await cell(page, 'Happiness, juillet 2026').click();
    await page.keyboard.type('beaucoup');
    await page.keyboard.press('Enter');
    await expect(page.getByText(/Happiness, juillet 2026: Tapez un nombre/)).toBeVisible();
    await expectAccessible(page);
  });

  test('speaks Spanish', async ({ page }) => {
    await openLife(page, { language: 'es', theme: 'light' });
    await page.goto('/journal');
    await goToView(page, 'Seguimiento vital', 'es');
    await page.getByRole('button', { name: 'Añadir un ámbito' }).click();
    await page.getByLabel('Nombre').fill('Amigos');
    await page.getByRole('button', { name: 'Añadir ámbito' }).click();
    await expect(page.getByRole('region', { name: 'Ámbitos' }).getByRole('link')).toHaveText(['Health', 'Work', 'Amigos']);
    await expectAccessible(page);

    await page.getByRole('link', { name: 'Amigos' }).click();
    await expect(page.getByText('Añade un indicador para empezar a registrar valores.')).toBeVisible();
    await page.getByRole('button', { name: 'Añadir un indicador' }).click();
    await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Quedadas');
    await page.getByLabel('Tipo').selectOption('number');
    await page.getByRole('button', { name: 'Añadir indicador' }).click();
    await expect(page.getByRole('table', { name: 'Quedadas', exact: true })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Quedadas', exact: true }).getByRole('columnheader')).toHaveText(
      ['Año', 'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'],
    );
    await expectAccessible(page);
  });
});
