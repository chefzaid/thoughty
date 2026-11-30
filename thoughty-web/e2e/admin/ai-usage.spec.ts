import type { Page } from '@playwright/test';

import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';
import { setupMockApp } from '../support/mockApp';
import { goToView } from '../support/navigation';

const axeViolations = async (page: Page) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include('.admin-page')
    .analyze();
  return results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
};

const totals = (requests: number, totalTokens: number, cost: number) => ({
  requests, promptTokens: totalTokens - 100, completionTokens: 100, reasoningTokens: 0, totalTokens, cost,
});

const WEEK = {
  days: 7 as const,
  since: '2026-11-23T09:00:00.000Z',
  totals: totals(12, 4_100, 0.0123),
  byModel: [
    { model: 'openai/gpt-4o-mini', ...totals(10, 3_000, 0.002) },
    { model: 'anthropic/claude-3.5-haiku', ...totals(2, 1_100, 0.0103) },
  ],
  byTask: [
    { task: 'chat' as const, ...totals(6, 2_600, 0.0105) },
    { task: 'moderation' as const, ...totals(2, 400, 0.0004) },
    { task: null, ...totals(4, 1_100, 0.0014) },
  ],
  byKey: [{ key: 'server' as const, ...totals(12, 4_100, 0.0123) }],
  topWriters: [
    { id: 7, username: 'maya', aiDisabled: true, requests: 9, totalTokens: 3_600, cost: 0.011 },
    { id: 8, username: 'lena', aiDisabled: false, requests: 3, totalTokens: 500, cost: 0.0013 },
  ],
};

test.describe('Admin › AI usage', () => {
  test('reports a period by model, task, key and writer, and leads to a writer’s AI access', async ({ page }) => {
    await setupMockApp(page, {
      startAuthenticated: true,
      moderation: { isAdmin: true, ai: { usage: { 7: WEEK }, writers: [{ id: 7, username: 'maya', aiDisabledAt: '2026-11-29T10:00:00.000Z' }] } },
    });
    await page.goto('/journal');
    await goToView(page, 'AI usage');

    // Thirty days by default, with nothing recorded
    await expect(page.getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
    await expect(page.getByText('No AI usage in this period.')).toBeVisible();
    await expect(page.getByText(/Each AI call is recorded with its task/)).toBeVisible();
    await expect(page.getByText(/before Thoughty recorded the task/)).toBeHidden();

    await page.getByRole('radio', { name: 'Last 7 days' }).check();
    const models = page.getByRole('table', { name: 'By model' });
    await expect(models.getByRole('row', { name: /anthropic\/claude-3\.5-haiku/ })).toContainText('1,100');
    const tasks = page.getByRole('table', { name: 'By task' });
    await expect(tasks.getByRole('row', { name: /Chat/ })).toContainText('2,600');
    await expect(tasks.getByRole('row', { name: /Report pre-check/ })).toContainText('$0.0004');
    await expect(tasks.getByRole('row', { name: /Not recorded/ })).toContainText('1,100');
    await expect(page.getByText('4 of these calls were made before Thoughty recorded the task of each call: they show as “Not recorded”.')).toBeVisible();
    await expect(page.getByRole('table', { name: 'By key' })).toContainText('Server key');
    const writers = page.getByRole('table', { name: 'Top writers by tokens' });
    await expect(writers.getByRole('row', { name: /maya/ })).toContainText('AI off');
    await expect(writers.getByRole('row', { name: /maya/ })).toContainText('$0.011');
    await expect(page.locator('.admin-totals')).toContainText('$0.0123');
    expect(await axeViolations(page)).toEqual([]);

    await writers.getByRole('link', { name: 'AI access for maya' }).click();
    await expect(page).toHaveURL(/\/admin\/ai-access\?writer=7$/);
    await expect(page.locator('.admin-writer').first()).toContainText('AI off since');
  });

  test('in French and dark, at a phone’s width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr' }, moderation: { isAdmin: true, ai: { usage: { 7: WEEK } } } });
    await page.goto('/journal');
    await goToView(page, 'Utilisation de l’IA', 'fr');

    await page.getByRole('radio', { name: '7 derniers jours' }).check();
    await expect(page.getByRole('table', { name: 'Par modèle' })).toContainText('1 100');
    await expect(page.getByRole('table', { name: 'Par tâche' })).toContainText('Pré-examen des signalements');
    await expect(page.getByRole('table', { name: 'Par tâche' }).getByRole('row', { name: /Non enregistrée/ })).toContainText('1 100');
    await expect(page.getByRole('table', { name: 'Par clé' })).toContainText('Clé du serveur');
    await expect(page.getByRole('table', { name: 'Auteurs qui utilisent le plus de jetons' })).toContainText('IA désactivée');
    expect(await axeViolations(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
