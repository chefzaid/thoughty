import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 14b: a marker typed after `|` beside a month's value (`2 | breakup`), saved with it, shown in its
 * cell as typed, refused on its own, and drawn on the metric's chart, in English and French, with axe.
 */
const NOW = new Date('2026-12-06T10:00:00');
const at = '2026-01-05T09:00:00.000Z';
type Language = 'en' | 'fr';

const NAMES = { en: { socials: 'Socials', love: 'Love life' }, fr: { socials: 'Relations', love: 'Vie amoureuse' } } as const;

/** Socials with a monthly 1–5 Love life rating over the first half of 2026. */
function life(language: Language): MockLifeOptions {
  const names = NAMES[language];
  return {
    areas: [{ id: 1, name: names.socials, icon: '🫂', color: null, description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [{ id: 1, areaId: 1, subAreaId: null, name: names.love, helpText: null, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 }],
    values: ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05'].map((period, index) => ({ metricId: 1, period, value: [4, 4, 2, 3, 4][index]!, text: null, notApplicable: false })),
  };
}

async function open(page: Page, language: Language) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, {
    startAuthenticated: true,
    config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true },
    life: life(language),
  });
  await page.goto('/life/1');
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking markers typed in a cell', () => {
  test('types a marker beside a month’s value and finds it on the metric’s chart, in English', async ({ page }) => {
    const { state } = await open(page, 'en');
    await expect(page.getByText(/Type \| after a value to mark something that happened then/)).toBeVisible();
    const march = page.getByRole('textbox', { name: 'Love life, March 2026' });
    await march.fill('2 | breakup');
    await march.press('Enter');
    await expect(page.getByText('Love life, March 2026 saved.')).toBeAttached();
    expect(state.life.values).toContainEqual(expect.objectContaining({ metricId: 1, period: '2026-03', value: 2, marker: 'breakup' }));
    await expect(march).toHaveValue('2 | breakup');

    // A marker never goes on its own
    const june = page.getByRole('textbox', { name: 'Love life, June 2026' });
    await june.fill('| moved');
    await june.press('Enter');
    await expect(page.getByText('Love life, June 2026: A marker goes beside a value: type the value before |.')).toBeVisible();
    expect(state.life.values.some((value) => value.period === '2026-06')).toBe(false);
    await june.fill('');
    await june.press('Enter');

    const chart = page.getByRole('img', { name: /Love life/ }).first();
    await expect(chart).toHaveAccessibleDescription(/Markers: breakup, March 16, 2026\./);
    await expect(page.locator('.life-chart-event--marker').first()).toHaveAttribute('title', 'breakup, March 16, 2026');
    await expectAccessible(page);

    // Taken off by typing the value alone
    await march.fill('2');
    await march.press('Enter');
    await expect.poll(() => state.life.values.find((value) => value.period === '2026-03')).not.toHaveProperty('marker');
  });

  test('types a marker without words, in French', async ({ page }) => {
    const { state } = await open(page, 'fr');
    const april = page.getByRole('textbox', { name: 'Vie amoureuse, avril 2026' });
    await april.fill('3 |');
    await april.press('Enter');
    await expect.poll(() => state.life.values.find((value) => value.period === '2026-04')).toMatchObject({ value: 3, marker: '' });
    await expect(april).toHaveValue('3 |');
    await expect(page.getByRole('img', { name: /Vie amoureuse/ }).first()).toHaveAccessibleDescription(/Repères : Repère, 15 avril 2026\./);
    await expectAccessible(page);
  });
});
