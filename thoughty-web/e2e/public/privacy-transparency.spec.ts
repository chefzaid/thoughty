import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';
import { setupMockApp } from '../support/mockApp';

const axeViolations = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include('.legal-page').analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

test.describe('Transparency in the Privacy Policy', () => {
  test('says where data is hosted, who receives what and how long it is kept, reached from the help centre', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/help/privacy-and-account/what-is-encrypted');

    await page.getByRole('link', { name: 'Every service that receives your data, and what it receives' }).click();
    await expect(page).toHaveURL(/\/privacy#privacy-processors$/);
    const processors = page.locator('#privacy-processors');
    await expect(processors.getByRole('heading', { name: 'Who receives your data' })).toBeInViewport();
    await expect(processors.getByRole('listitem')).toHaveCount(7);
    await expect(processors).toContainText('OpenRouter');
    await expect(page.locator('#privacy-hosting')).toContainText('on a server cluster in the European Union');
    await expect(page.locator('#privacy-retention')).toContainText('30 days in the recycle bin');
    await expect(page.locator('#privacy-retention')).toContainText('up to 35 days');
    await expect(page.locator('#privacy-authorities')).toHaveCount(0);
    expect(await axeViolations(page)).toEqual([]);
  });

  test('reads in French, from the French help centre', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/fr/help/privacy-and-account/delete-account');

    await page.getByRole('link', { name: 'Combien de temps Thoughty garde chaque type de données' }).click();
    await expect(page).toHaveURL(/\/fr\/privacy#privacy-retention$/);
    await expect(page.getByRole('heading', { name: 'Combien de temps nous les gardons' })).toBeInViewport();
    await expect(page.getByRole('heading', { name: 'Où vos données sont hébergées' })).toBeVisible();
    await expect(page.locator('#privacy-hosting')).toContainText('dans l’Union européenne');
    expect(await axeViolations(page)).toEqual([]);
  });

  test('stays accessible in the light theme', async ({ page }) => {
    await setupMockApp(page);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/privacy#privacy-device');
    await expect(page.locator('body')).toHaveClass(/(^|\s)light-mode(\s|$)/);
    await expect(page.getByRole('heading', { name: 'Cookies and your device' })).toBeInViewport();
    expect(await axeViolations(page)).toEqual([]);
  });
});
