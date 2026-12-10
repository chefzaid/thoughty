import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * A log's calendar, records, sorting, search and repeating items (ADR 0029 › Logs): the items of a month on their days,
 * the best cost, the table sorted by a field and searched, and an item made to repeat every month, in English and
 * French, with axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

function life(): MockLifeOptions {
  const cost = (value: number, indoors = 1) => [{ fieldId: 33, value, text: null, date: null }, { fieldId: 34, value: indoors, text: null, date: null }];
  return {
    areas: [{ id: 1, name: 'Health', icon: '🏃', color: '#3A86FF', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    logs: [{ id: 4, areaId: 1, name: 'Sessions', icon: '🏋️', position: 0, archived: false }],
    logFields: [
      { id: 33, logId: 4, name: 'Cost', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [], position: 0 },
      { id: 34, logId: 4, name: 'Indoors', type: 'boolean', minValue: null, maxValue: null, unit: null, labels: [], position: 1 },
    ],
    logItems: [
      { id: 120, logId: 4, title: 'Climbing', status: 'done', occurredOn: '2026-06-02', endedOn: '2026-06-03', createdAt: at, updatedAt: at, values: cost(18, 0) },
      { id: 121, logId: 4, title: 'Yoga', status: 'done', occurredOn: '2026-06-10', endedOn: null, createdAt: at, updatedAt: at, values: cost(25) },
      { id: 122, logId: 4, title: 'Pilates', status: 'done', occurredOn: '2026-05-20', endedOn: null, createdAt: at, updatedAt: at, values: cost(12) },
      { id: 123, logId: 4, title: 'Surfing', status: 'wishlist', occurredOn: null, endedOn: null, createdAt: at, updatedAt: at, values: [] },
    ],
  };
}

async function openLogs(page: Page, language: 'en' | 'fr') {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: 'dark', lifeTracking: true }, life: life() });
  await page.goto('/life/1');
  return { app, logs: page.getByRole('region', { name: language === 'en' ? 'Logs' : 'Carnets' }) };
}

test.describe('Life tracking log views', () => {
  test('shows a month on a calendar, sorts by a field and makes an item repeat, in English', async ({ page }) => {
    const { app, logs } = await openLogs(page, 'en');
    await logs.getByRole('button', { name: 'Calendar' }).click();
    const june = logs.getByRole('table', { name: 'June 2026' });
    await expect(june.getByRole('cell', { name: 'Tuesday, June 2' }).getByRole('button', { name: 'Climbing' })).toBeVisible();
    await expect(june.getByRole('cell', { name: 'Wednesday, June 3' }).getByRole('button', { name: 'Climbing' })).toBeVisible();
    await expect(logs.getByText('1 item has no day, so it is not on the calendar.')).toBeVisible();
    await logs.getByRole('button', { name: /Earlier month/ }).click();
    await expect(logs.getByRole('table', { name: 'May 2026' }).getByRole('button', { name: 'Pilates' })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);

    await logs.getByRole('button', { name: 'Timeline' }).click();
    const year = logs.getByRole('region', { name: '2026' });
    await expect(year.getByRole('button', { name: /^Climbing, June 2, 2026 – June 3, 2026/ })).toBeVisible();
    await expect(year.getByRole('button')).toHaveCount(3);

    await logs.getByRole('button', { name: 'Records' }).click();
    const records = logs.getByRole('table', { name: 'Records of Cost' });
    await expect(records.getByRole('row')).toHaveCount(2);
    await expect(records.getByRole('row').nth(1)).toContainText('3');

    await logs.getByRole('button', { name: 'Table' }).click();
    await logs.getByLabel('Sort by').selectOption({ label: 'Cost, highest first' });
    await expect(logs.getByRole('table').getByRole('rowheader')).toHaveText(['Yoga', 'Climbing', 'Pilates', 'Surfing']);
    await logs.getByLabel('Search').fill('CLIMB');
    await expect(logs.getByRole('table').getByRole('rowheader')).toHaveText(['Climbing']);
    await logs.getByLabel('Search').fill('rowing');
    await expect(logs.getByText('No item matches this search.')).toBeVisible();
    await logs.getByLabel('Search').fill('');
    await logs.getByLabel('Only').selectOption({ label: 'No' });
    await expect(logs.getByRole('table').getByRole('rowheader')).toHaveText(['Climbing']);
    await logs.getByLabel('Only').selectOption({ label: 'Every value' });

    await logs.getByRole('button', { name: 'Edit Yoga' }).click();
    const form = logs.getByRole('group', { name: 'Change Yoga' });
    await form.getByLabel('Repeats').selectOption({ label: 'Every month' });
    const tag = form.getByRole('combobox', { name: 'Add a tag' });
    await tag.fill('flow');
    await tag.press('Enter');
    await form.getByRole('button', { name: 'Save' }).click();
    await expect(logs.getByRole('table').getByRole('row', { name: /Yoga/ })).toContainText('Every month');
    await expect(logs.getByRole('table').getByRole('row', { name: /Yoga/ })).toContainText('#flow');
    expect(app.state.life.logItems.find((item) => item.id === 121)?.tags).toEqual(['flow']);
  });

  test('names the calendar, the sorting and the repeat in French', async ({ page }) => {
    const { logs } = await openLogs(page, 'fr');
    await logs.getByRole('button', { name: 'Calendrier' }).click();
    await expect(logs.getByRole('table', { name: 'juin 2026' })).toBeVisible();
    await logs.getByRole('button', { name: 'Tableau' }).click();
    await expect(logs.getByLabel('Trier par')).toBeVisible();
    await logs.getByRole('button', { name: 'Modifier Yoga' }).click();
    await expect(logs.getByLabel('Se répète')).toHaveValue('');
  });
});
