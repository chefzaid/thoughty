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

test.describe('Admin › AI models', () => {
  test('shows each task’s model and where it comes from, and sets and clears an override', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, moderation: { isAdmin: true } });
    await page.goto('/journal');
    await goToView(page, 'AI models');

    await expect(page).toHaveURL(/\/admin\/ai-models$/);
    await expect(page.getByRole('heading', { name: 'AI models', level: 1 })).toBeVisible();
    await expect(page.getByText('A change reaches every server within 30 seconds')).toBeVisible();
    const chat = page.getByRole('listitem', { name: 'Chat' });
    await expect(chat).toContainText('From OPENROUTER_TAG_MODEL');
    await expect(chat).toContainText('In effect openai/gpt-4o-mini');
    await expect(chat).toContainText('A writer’s own model for this task, chosen in their AI Configuration, comes first.');
    await expect(page.getByRole('listitem', { name: 'Search by meaning' })).toContainText('Built-in default');
    await expect(page.getByRole('listitem', { name: 'Report pre-check' })).toContainText('Writers cannot choose their own model for this task.');
    expect(await axeViolations(page)).toEqual([]);

    const field = chat.getByRole('textbox', { name: 'Model id for Chat' });
    await field.fill('not a model');
    await chat.getByRole('button', { name: 'Save' }).click();
    await expect(chat.getByRole('alert')).toHaveText('Enter an OpenRouter model id: a provider, a slash and a model, such as openai/gpt-4o-mini.');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(state.moderation.ai.modelChanges).toEqual([]);

    await field.fill(' anthropic/claude-3.5-haiku ');
    await chat.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('Chat now uses anthropic/claude-3.5-haiku.');
    await expect(chat).toContainText('Admin override');
    await expect(chat).toContainText('Set by TestUser on');
    await expect(chat).toContainText('Without the override: openai/gpt-4o-mini');
    await expect(field).toHaveValue('');
    expect(await axeViolations(page)).toEqual([]);

    await chat.getByRole('button', { name: 'Clear override' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('Chat is back on openai/gpt-4o-mini.');
    await expect(chat.getByRole('button', { name: 'Clear override' })).toHaveCount(0);
    expect(state.moderation.ai.modelChanges).toEqual([
      { task: 'chat', model: 'anthropic/claude-3.5-haiku' },
      { task: 'chat', model: null },
    ]);
  });

  test('in French, at a phone’s width, and refused to anyone but an admin', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { state } = await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr', theme: 'light' }, moderation: { isAdmin: true } });
    await page.goto('/journal');
    await goToView(page, 'Modèles d’IA', 'fr');

    const tags = page.getByRole('listitem', { name: 'Tags' });
    await expect(tags).toContainText('Depuis OPENROUTER_TAG_MODEL');
    await tags.getByRole('textbox', { name: 'Identifiant du modèle pour Tags' }).fill('mistralai/mistral-small-3.1-24b-instruct');
    await tags.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('Tags utilise désormais mistralai/mistral-small-3.1-24b-instruct.');
    await expect(tags).toContainText('Choix d’un administrateur');
    expect(await axeViolations(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    state.moderation.isAdmin = false;
    await page.goto('/admin/ai-models');
    await expect(page.getByRole('alert')).toContainText('Seul un administrateur peut faire cela.');
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Administration', exact: true })).toHaveCount(0);
  });
});
