import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import type { MockEntry } from '../support/mockApp.shared';
import { expect, test } from '../support/test';

/**
 * The journal's mood as a Life tracking metric (ADR 0029 › The journal's mood as a metric): each month with moods is
 * their average, worked out and not typed over, a month without one takes a mood by hand, and the type is offered in
 * the metric form with what it does, in English, with axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

function life(): MockLifeOptions {
  const words = ['Very low', 'Low', 'Okay', 'Good', 'Very good'].map((label, index) => ({ value: index + 1, label }));
  return {
    areas: [{ id: 1, name: 'Life', icon: '🌱', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [{
      id: 7, areaId: 1, subAreaId: null, name: 'Mood', helpText: null, type: 'mood', frequency: 'month', direction: 'higher', unit: null,
      minValue: 1, maxValue: 5, labels: words, archived: false, position: 0, checkIn: false,
    }],
  };
}

const entry = (id: number, date: string, mood: number | null): MockEntry =>
  ({ id, date, index: 1, title: `Day ${id}`, content: 'Text.', tags: [], visibility: 'private', diaryId: 1, mood });

test.describe('the journal’s mood as a metric', () => {
  test('averages each month’s moods, takes a mood by hand in a month without one, and is offered in the form', async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    const app = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'en', theme: 'dark', lifeTracking: true },
      life: life(),
      initialEntries: [entry(301, '2026-06-02', 4), entry(302, '2026-06-09', 5), entry(303, '2026-06-10', 2), entry(304, '2026-05-04', null)],
    });
    await page.goto('/life/1');

    const grid = page.getByRole('table', { name: 'Mood' });
    await expect(grid.getByText('Mood, June 2026: 3.67, counted from your entries.')).toBeAttached();
    await expect(grid.getByRole('textbox', { name: 'Mood, June 2026' })).toHaveCount(0);
    const may = grid.getByRole('textbox', { name: 'Mood, May 2026' });
    await may.fill('2');
    await may.press('Tab');
    await expect.poll(() => app.state.life.values.find((value) => value.metricId === 7)).toMatchObject({ period: '2026-05', value: 2 });
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);

    await page.getByRole('button', { name: 'Add a metric' }).click();
    const form = page.getByRole('group', { name: 'Add a metric' });
    await form.getByLabel('Type').selectOption('mood');
    await expect(form.getByText(/Your journal’s mood: each period’s value is the average/)).toBeVisible();
    await expect(form.getByText('The check-in never asks for it: your entries’ moods give it.')).toBeVisible();
  });
});
