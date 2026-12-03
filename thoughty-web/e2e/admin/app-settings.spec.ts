import type { Page } from '@playwright/test';

import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';
import { setupMockApp } from '../support/mockApp';
import { goToView } from '../support/navigation';

const axeViolations = async (page: Page) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
};

test.describe('Admin › App settings', () => {
  test('makes Thoughty read-only and back, publishes an announcement with a preview, and changes a limit', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, moderation: { isAdmin: true } });
    await page.goto('/journal');
    await goToView(page, 'App settings');

    await expect(page).toHaveURL(/\/admin\/settings$/);
    await expect(page.getByRole('heading', { name: 'App settings', level: 1 })).toBeVisible();
    await expect(page.getByText(/reaches every server within 30 seconds/)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);

    // Read-only maintenance, with the admin's banner following at once
    const maintenance = page.getByRole('region', { name: 'Read-only maintenance' });
    await expect(maintenance).toContainText('Off: writers save as usual.');
    await maintenance.getByLabel('Message to writers (optional)').fill('Back by 10:00 UTC');
    await maintenance.getByLabel('Note for the admin log (optional)').fill('Database upgrade');
    await maintenance.getByRole('button', { name: 'Make Thoughty read-only' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('Thoughty is read-only. Every server applies it within 30 seconds.');
    await expect(maintenance).toContainText('turned on by TestUser');
    await expect(page.getByRole('status').filter({ hasText: 'Thoughty is read-only for maintenance.' })).toContainText('Back by 10:00 UTC');
    expect(await axeViolations(page)).toEqual([]);
    await maintenance.getByRole('button', { name: 'Turn read-only off' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('Thoughty is writable again.');
    await expect(page.getByRole('status').filter({ hasText: 'Thoughty is read-only for maintenance.' })).toHaveCount(0);

    // The announcement, checked and previewed in each language
    const announcement = page.getByRole('region', { name: 'Announcement' });
    await announcement.getByRole('button', { name: 'Publish' }).click();
    await expect(announcement.getByRole('alert')).toHaveText('Write the announcement in English, French or Spanish.');
    await announcement.getByLabel('Text in English').fill('Thoughty will be read-only on Sunday.');
    await announcement.getByLabel('Kind').selectOption('warning');
    const preview = announcement.getByRole('group', { name: 'Preview' });
    await expect(preview.locator('.app-banner')).toHaveCount(3);
    await expect(preview.locator('.app-banner').nth(1)).toContainText('Thoughty will be read-only on Sunday.');
    await announcement.getByLabel('Text in Spanish').fill('Thoughty estará en modo de solo lectura el domingo.');
    await expect(preview.locator('.app-banner').nth(2)).toContainText('Thoughty estará en modo de solo lectura el domingo.');
    await expect(preview.locator('[lang="es"] .app-banner')).toHaveCount(1);
    await announcement.getByRole('button', { name: 'Publish' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('The announcement is published.');
    await expect(announcement).toContainText('by TestUser');
    await expect(page.getByRole('status').filter({ hasText: 'Important' })).toContainText('Thoughty will be read-only on Sunday.');
    expect(await axeViolations(page)).toEqual([]);
    await announcement.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('The announcement is unpublished.');
    await expect(announcement).toContainText('No announcement is published.');

    // A limit, within its bounds, then back to its default
    const devices = page.getByRole('listitem', { name: 'Devices with the writing reminder, per writer' });
    await expect(devices).toContainText('In effect: 10. Default: 10. Allowed: 1 to 20.');
    const value = devices.getByRole('spinbutton', { name: 'New value for “Devices with the writing reminder, per writer”' });
    await value.fill('25');
    await devices.getByRole('button', { name: 'Save' }).click();
    await expect(devices.getByRole('alert')).toHaveText('Enter a whole number from 1 to 20.');
    await value.fill('3');
    await devices.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('“Devices with the writing reminder, per writer” is now 3.');
    await expect(devices).toContainText('In effect: 3.');
    await devices.getByRole('button', { name: 'Reset to default' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('“Devices with the writing reminder, per writer” is back to its default, 10.');
    await expect(devices.getByRole('button', { name: 'Reset to default' })).toHaveCount(0);

    expect(state.moderation.appSettings.changes).toEqual([
      { action: 'maintenance_on', note: 'Database upgrade' },
      { action: 'maintenance_off', note: null },
      { action: 'banner_publish', note: null },
      { action: 'banner_unpublish', note: null },
      { action: 'limit_set', note: null },
      { action: 'limit_reset', note: null },
    ]);
  });

  test('in French, light, at a phone’s width, and refused to anyone but an admin', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr', theme: 'light' },
      moderation: { isAdmin: true, appSettings: { limits: { uploadFileMb: 2 } } },
    });
    await page.goto('/journal');
    await goToView(page, 'Réglages de l’app', 'fr');

    await expect(page.getByRole('heading', { name: 'Réglages de l’app', level: 1 })).toBeVisible();
    const files = page.getByRole('listitem', { name: 'Fichier le plus lourd (images, audio, PDF, texte)' });
    await expect(files).toContainText('En vigueur : 2 Mo. Par défaut : 5 Mo. Permis : de 1 Mo à 10 Mo.');
    await files.getByRole('button', { name: 'Revenir à la valeur par défaut' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('« Fichier le plus lourd (images, audio, PDF, texte) » est revenue à sa valeur par défaut, 5 Mo.');

    const announcement = page.getByRole('region', { name: 'Annonce' });
    await announcement.getByLabel('Texte en français').fill('Maintenance dimanche matin.');
    await expect(announcement.getByRole('group', { name: 'Aperçu' }).locator('.app-banner').first()).toContainText('Maintenance dimanche matin.');
    expect(await axeViolations(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    state.moderation.isAdmin = false;
    await page.goto('/admin/settings');
    await expect(page.getByRole('alert')).toContainText('Seul un administrateur peut faire cela.');
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Administration', exact: true })).toHaveCount(0);
  });
});
