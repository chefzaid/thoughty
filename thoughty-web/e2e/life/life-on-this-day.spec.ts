import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking in Highlights' on this day: the log items and daily values of this month and day in earlier years ("a
 * year ago today you were in Lisbon"), each opening its area, only while Life tracking is on, in English and French, with axe.
 */
const NOW = new Date('2026-12-10T10:00:00');
const at = '2025-01-01T09:00:00.000Z';

function life(names: { area: string; log: string }): MockLifeOptions {
  return {
    areas: [{ id: 1, name: names.area, icon: '✈️', color: '#3A86FF', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    logs: [{ id: 4, areaId: 1, name: names.log, icon: '🧳', position: 0, archived: false }],
    logItems: [
      { id: 120, logId: 4, title: 'Lisbon', status: 'done', occurredOn: '2025-12-08', endedOn: '2025-12-14', createdAt: at, updatedAt: at, values: [] },
      { id: 121, logId: 4, title: 'Kyoto', status: 'done', occurredOn: '2021-12-10', endedOn: null, createdAt: at, updatedAt: at, values: [] },
      { id: 122, logId: 4, title: 'Porto', status: 'wishlist', occurredOn: '2024-12-10', endedOn: null, createdAt: at, updatedAt: at, values: [] },
    ],
    metrics: [{
      id: 7, areaId: 1, subAreaId: null, name: 'Mood', helpText: null, type: 'rating', frequency: 'day', direction: 'higher', unit: null,
      minValue: 1, maxValue: 5, labels: [{ value: 4, label: 'Good' }], archived: false, position: 0,
    }],
    values: [
      { metricId: 7, period: '2025-12-10', value: 4, text: null, notApplicable: false },
      { metricId: 7, period: '2025-12-09', value: 2, text: null, notApplicable: false },
    ],
  };
}

async function openHighlights(page: Page, language: 'en' | 'fr', lifeTracking: boolean, names: { area: string; log: string }) {
  await page.clock.setFixedTime(NOW);
  await setupMockApp(page, { startAuthenticated: true, config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking }, life: life(names) });
  await page.goto('/journal');
  await page.getByRole('button', { name: language === 'fr' ? 'Moments forts' : 'Highlights' }).click();
}

test.describe('Life tracking on this day in Highlights', () => {
  test('shows the trips of this day in earlier years, each opening its area, in English', async ({ page }) => {
    await openHighlights(page, 'en', true, { area: 'Travels', log: 'Trips' });
    const section = page.locator('.life-on-this-day');
    await expect(section.getByRole('heading', { name: 'On this day in Life tracking' })).toBeVisible();
    await expect(section.getByText('1 year ago')).toBeVisible();
    await expect(section.getByText('5 years ago')).toBeVisible();
    await expect(section.getByRole('link', { name: /^Lisbon/ })).toContainText('🧳 Trips · December 8, 2025 to December 14, 2025');
    await expect(section.getByRole('link', { name: /^Porto/ })).toHaveCount(0);
    await expect(section.getByRole('link', { name: /^Mood/ })).toHaveText('Mood 4/5, Good✈️ Travels · What you recorded');
    const results = await new AxeBuilder({ page }).include('.life-on-this-day').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);

    await section.getByRole('link', { name: /^Kyoto/ }).click();
    await expect(page).toHaveURL(/\/life\/1$/);
  });

  test('says it in French, and shows nothing of the logs while Life tracking is off', async ({ page }) => {
    await openHighlights(page, 'fr', true, { area: 'Voyages', log: 'Séjours' });
    await expect(page.getByRole('heading', { name: 'Ce jour-là dans votre suivi de vie' })).toBeVisible();
    await expect(page.locator('.life-on-this-day').getByRole('link', { name: /^Lisbon/ })).toContainText('du 8 décembre 2025 au 14 décembre 2025');

    await openHighlights(page, 'en', false, { area: 'Travels', log: 'Trips' });
    await expect(page.getByRole('heading', { name: 'Highlights' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'On this day in Life tracking' })).toHaveCount(0);
  });
});
