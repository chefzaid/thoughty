import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 16: quick capture (`Ctrl+Shift+Space`) logging a metric's value for its current period, read as
 * the grids read it, or an item done today in a log, beside the one-line note, in English and French, with axe.
 */
const NOW = new Date('2026-12-05T10:00:00');
const at = '2026-12-01T09:00:00.000Z';

/** Health with a monthly Happiness rating asked in the check-in, and a Books log. */
function life(names: { area: string; metric: string; log: string }): MockLifeOptions {
  return {
    areas: [{ id: 1, name: names.area, icon: '🏃', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [{ id: 6, areaId: 1, subAreaId: null, name: names.metric, helpText: null, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 }],
    values: [],
    logs: [{ id: 4, areaId: 1, name: names.log, icon: '📚', position: 0, archived: false }],
  };
}

async function open(page: Page, language: 'en' | 'fr', names: { area: string; metric: string; log: string }) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: 'dark', lifeTracking: true }, life: life(names) });
  await page.goto('/journal');
  // The shortcut is the app's once it has loaded, with its menu
  await expect(page.getByRole('button', { name: language === 'fr' ? 'Capture rapide' : 'Quick capture' })).toBeVisible();
  await page.keyboard.press('Control+Shift+Space');
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Quick capture for Life tracking', () => {
  test('logs a metric’s value and a log item from quick capture, in English', async ({ page }) => {
    const app = await open(page, 'en', { area: 'Health', metric: 'Happiness', log: 'Books' });
    const dialog = page.getByRole('dialog', { name: 'Quick capture' });
    await expect(dialog.getByRole('radio', { name: 'Note' })).toBeChecked();
    await expect(dialog.getByRole('textbox', { name: "What's on your mind?" })).toBeFocused();

    await dialog.getByRole('radio', { name: 'Value' }).check();
    await expect(dialog.getByRole('combobox', { name: 'Metric' })).toHaveValue(/^6:/);
    await expect(dialog.getByText(/^For December 2026/)).toBeVisible();
    await expectAccessible(page);
    await dialog.getByRole('textbox', { name: 'Value' }).fill('4 | flu');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('Happiness, December 2026 saved.')).toBeVisible();
    await expect.poll(() => app.state.life.values.find((value) => value.metricId === 6 && value.period === '2026-12')?.value).toBe(4);

    await page.keyboard.press('Control+Shift+Space');
    await dialog.getByRole('radio', { name: 'Log item' }).check();
    await expect(dialog.getByRole('combobox', { name: 'Log' })).toHaveValue('4');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Give the item a title.');
    await dialog.getByRole('textbox', { name: 'Title' }).fill('Dune');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('“Dune” is saved in Books.')).toBeVisible();
    await expect.poll(() => app.state.life.logItems.find((item) => item.title === 'Dune')?.occurredOn).toBe('2026-12-05');
  });

  test('offers the same in French', async ({ page }) => {
    await open(page, 'fr', { area: 'Santé', metric: 'Bonheur', log: 'Livres' });
    const dialog = page.getByRole('dialog', { name: 'Capture rapide' });
    await dialog.getByRole('radio', { name: 'Valeur' }).check();
    await expect(dialog.getByText(/^Pour décembre 2026/)).toBeVisible();
    await dialog.getByRole('textbox', { name: 'Valeur' }).fill('s.o.');
    await dialog.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page.getByText('Bonheur, décembre 2026 enregistré.')).toBeVisible();
  });
});
