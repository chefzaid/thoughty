import { test, expect, type Locator } from '../support/test';
import { setupMockApp } from '../support/mockApp';

/** The box of a section, which the test expects to be laid out. */
async function boxOf(section: Locator) {
  const box = await section.boundingBox();
  if (!box) throw new Error('The section is not laid out');
  return box;
}

test.describe('Import / Export page layout', () => {
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    test(`stacks Export above Import, each as wide as the sections after them (${viewport.width}px)`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await setupMockApp(page, { startAuthenticated: true });
      await page.goto('/import-export');

      const exportBox = await boxOf(page.locator('#export-section'));
      const importBox = await boxOf(page.locator('#import-section'));
      const formatBox = await boxOf(page.locator('section.format-section'));

      expect(Math.round(exportBox.width)).toBe(Math.round(formatBox.width));
      expect(Math.round(importBox.width)).toBe(Math.round(formatBox.width));
      expect(Math.round(exportBox.x)).toBe(Math.round(formatBox.x));
      expect(Math.round(importBox.x)).toBe(Math.round(formatBox.x));
      expect(importBox.y).toBeGreaterThanOrEqual(exportBox.y + exportBox.height);
      const hasHorizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      expect(hasHorizontalScroll).toBe(false);
    });
  }

  test('a link to the Import section still scrolls to it and marks it', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true });
    await page.goto('/import-export?section=import');

    const importSection = page.locator('#import-section');
    await expect(importSection).toHaveClass(/is-route-target/);
    await expect(importSection).toBeInViewport();
    await expect(page.locator('#export-section')).not.toHaveClass(/is-route-target/);

    await page.locator('.io-route-actions').getByRole('button', { name: 'Export', exact: true }).click();
    await expect(page.locator('#export-section')).toHaveClass(/is-route-target/);
    await expect(page.locator('#export-section')).toBeInViewport();
  });
});
