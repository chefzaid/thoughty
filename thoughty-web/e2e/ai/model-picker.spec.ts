import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';
import { setupMockApp } from '../support/mockApp';

test.describe('OpenRouter model picker', () => {
  test('lists the OpenRouter models, filters them, and saves the chosen one', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true });

    await page.goto('/profile');
    const trigger = page.locator('.model-dropdown-trigger');
    await expect(trigger).toHaveText('openai/gpt-4o-mini');

    await trigger.click();
    const items = page.locator('.model-dropdown-item');
    await expect(items.locator('.model-dropdown-item-name')).toHaveText([
      'Anthropic: Claude 3.5 Haiku',
      'Mistral: Mistral Small 3.1 24B',
      'OpenAI: GPT-4o-mini',
    ]);

    await page.getByPlaceholder('Search models...').fill('haiku');
    await expect(items).toHaveCount(1);
    await items.click();
    await expect(trigger).toHaveText('Anthropic: Claude 3.5 Haiku');

    await page.getByRole('button', { name: 'Save Changes' }).click();
    await page.getByText('Saved successfully').waitFor();
    expect(state.config.openRouterModel).toBe('anthropic/claude-3.5-haiku');
  });

  for (const width of [1440, 1024, 768, 390]) {
    test(`shows the whole French auto-tag limit label beside the model at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr', theme: 'light' } });
      await page.goto('/profile');

      const section = page.locator('.profile-section').filter({ has: page.getByRole('heading', { name: 'Configuration IA', exact: true }) });
      const label = section.getByText('Limite de tags automatiques', { exact: true });
      await expect(label).toBeVisible();
      const layout = await section.locator('.ai-settings-row').evaluate((row) => {
        const box = (selector: string) => row.querySelector(selector)!.getBoundingClientRect();
        const text = row.querySelector<HTMLElement>('.ai-setting-maxtags .setting-label')!;
        return {
          row: row.getBoundingClientRect(),
          label: box('.ai-setting-maxtags .setting-label'),
          labelClipped: text.scrollWidth > text.clientWidth,
          limit: box('#profile-auto-tag-max-tags'),
          model: box('.model-dropdown-trigger'),
        };
      });
      // The label is never cut off: it fits in its field, inside the section, and the field stays usable
      expect(layout.labelClipped).toBe(false);
      expect(layout.label.right).toBeLessThanOrEqual(layout.row.right + 0.5);
      expect(layout.limit.right).toBeLessThanOrEqual(layout.row.right + 0.5);
      expect(layout.limit.width).toBeGreaterThanOrEqual(100);
      if (width > 640) {
        // Side by side, the two inputs share one baseline however many lines the label takes
        expect(Math.abs(layout.limit.bottom - layout.model.bottom)).toBeLessThanOrEqual(1);
      }

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .include('.ai-settings-row')
        .analyze();
      expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
    });
  }
});
