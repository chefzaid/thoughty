import type { Page } from '@playwright/test';

import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';
import { setupMockApp } from '../support/mockApp';

const axeViolations = async (page: Page) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
};

const banner = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });

test.describe('The announcement and read-only maintenance', () => {
  test('shows the announcement as plain text, keeps it dismissed, and shows a new one again', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      moderation: { appSettings: { announcement: { en: 'Read-only on Sunday from <b>9:00</b> UTC.', severity: 'warning' } } },
    });
    await page.goto('/journal');

    const announcement = banner(page, 'Important');
    await expect(announcement).toContainText('Read-only on Sunday from <b>9:00</b> UTC.');
    await expect(announcement.locator('b')).toHaveCount(0);
    expect(await axeViolations(page)).toEqual([]);

    await announcement.getByRole('button', { name: 'Dismiss this announcement' }).click();
    await expect(announcement).toHaveCount(0);
    await expect.poll(() => state.moderation.appSettings.dismissedId).toBe(state.moderation.appSettings.announcement?.id);
    await page.reload();
    await expect(page.getByPlaceholder("What's on your mind?")).toBeVisible();
    await expect(banner(page, 'Important')).toHaveCount(0);

    // An admin publishes a new one: it shows again
    state.moderation.appSettings.announcement = {
      id: '00000000-0000-4000-8000-000000000999',
      en: 'Back to normal.',
      fr: '',
      es: '',
      severity: 'info',
      endsAt: null,
      publishedAt: new Date().toISOString(),
    };
    await page.reload();
    await expect(banner(page, 'Announcement')).toContainText('Back to normal.');
  });

  test('reads the announcement in French, or in English when the French is empty, at a phone’s width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr', theme: 'light' },
      moderation: { appSettings: { announcement: { en: 'Maintenance on Sunday.', fr: 'Maintenance dimanche.' } } },
    });
    await page.goto('/journal');
    await expect(banner(page, 'Annonce')).toContainText('Maintenance dimanche.');
    expect(await axeViolations(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    if (state.moderation.appSettings.announcement) state.moderation.appSettings.announcement.fr = '';
    await page.reload();
    await expect(banner(page, 'Annonce')).toContainText('Maintenance on Sunday.');
    await expect(page.getByRole('button', { name: 'Masquer cette annonce' })).toBeVisible();
  });

  test('reads the announcement in Spanish, else in English, else in French', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'es' },
      moderation: { appSettings: { announcement: { en: 'Maintenance on Sunday.', fr: 'Maintenance dimanche.', es: 'Mantenimiento el domingo.' } } },
    });
    await page.goto('/journal');
    await expect(banner(page, 'Anuncio')).toContainText('Mantenimiento el domingo.');
    expect(await axeViolations(page)).toEqual([]);

    const published = state.moderation.appSettings.announcement!;
    published.es = '';
    await page.reload();
    await expect(banner(page, 'Anuncio')).toContainText('Maintenance on Sunday.');
    published.en = '';
    await page.reload();
    await expect(banner(page, 'Anuncio')).toContainText('Maintenance dimanche.');
  });

  for (const language of ['en', 'fr'] as const) {
    test(`keeps the composer’s text when a save is refused during maintenance, and says why (${language})`, async ({ page }) => {
      const words = language === 'fr'
        ? { placeholder: "Qu'avez-vous à l'esprit ?", save: 'Enregistrer', banner: 'Thoughty est en lecture seule pour maintenance.', refused: 'Thoughty est en lecture seule pour maintenance, donc rien n’a été enregistré.' }
        : { placeholder: "What's on your mind?", save: 'Save', banner: 'Thoughty is read-only for maintenance.', refused: 'Thoughty is read-only for maintenance right now, so nothing was saved.' };
      const { state } = await setupMockApp(page, { startAuthenticated: true, config: { language } });
      await page.goto('/journal');
      const composer = page.getByPlaceholder(words.placeholder);
      await expect(composer).toBeVisible();

      // An admin turns maintenance on after the page opened: the refused save brings the banner
      state.moderation.appSettings.maintenance = { readOnly: true, message: 'Back by 10:00 UTC', since: new Date().toISOString(), updatedBy: 'owner' };
      await composer.fill('A thought I do not want to lose');
      const tags = page.locator('form').first().locator('input[placeholder="tags..."]');
      await tags.fill('work');
      await tags.press('Enter');
      await page.getByRole('button', { name: words.save, exact: true }).click();

      await expect(page.getByText(words.refused)).toBeVisible();
      await expect(composer).toHaveValue('A thought I do not want to lose');
      const maintenance = banner(page, words.banner);
      await expect(maintenance).toContainText('Back by 10:00 UTC');
      await expect(maintenance.getByRole('button')).toHaveCount(0);
      expect(await axeViolations(page)).toEqual([]);

      // Once it is off, the same text saves
      state.moderation.appSettings.maintenance = { readOnly: false, message: null, since: null, updatedBy: null };
      await page.getByRole('button', { name: words.save, exact: true }).click();
      await expect(composer).toHaveValue('');
      expect(state.entries.some((entry) => entry.content === 'A thought I do not want to lose')).toBe(true);
    });
  }

  for (const theme of ['dark', 'light'] as const) {
    for (const highContrast of [false, true]) {
      test(`shows both banners readably, ${theme}${highContrast ? ' high contrast' : ''}`, async ({ page }) => {
        await setupMockApp(page, {
          startAuthenticated: true,
          config: { theme, highContrast },
          moderation: { appSettings: { maintenance: { message: 'Back by 10:00 UTC' }, announcement: { en: 'Thank you for your patience.' } } },
        });
        await page.goto('/journal');
        await expect(banner(page, 'Thoughty is read-only for maintenance.')).toBeVisible();
        await expect(banner(page, 'Announcement')).toBeVisible();
        expect(await axeViolations(page)).toEqual([]);
      });
    }
  }

  test('says the file size limit in effect when a file is turned away', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, moderation: { appSettings: { limits: { uploadFileMb: 2 } } } });
    const status = page.waitForResponse((response) => response.url().endsWith('/api/app-status'));
    await page.goto('/journal');
    await status;
    await expect(page.getByPlaceholder("What's on your mind?")).toBeVisible();

    const scan = { name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(3 * 1024 * 1024) };
    await page.locator('input[type="file"]').first().setInputFiles([scan]);
    await expect(page.getByRole('alert')).toContainText('scan.pdf: File is too large. Maximum size is 2 MB.');
  });
});
