import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import type { MockEntry } from '../support/mockApp.shared';

const entry = (id: number, content: string, extra: Partial<MockEntry> = {}): MockEntry => ({
  id,
  date: `2026-07-${String(10 + id).padStart(2, '0')}`,
  index: 1,
  content,
  format: 'plain',
  tags: [],
  visibility: 'public',
  ...extra,
});

const MINE = entry(1, 'My walk by the sea, shared with everyone');
const SAMS = entry(2, 'Sam writes about running', { userId: 3, authorUsername: 'Sam' });

const axeViolations = async (page: import('@playwright/test').Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

test.describe('Share in the public feed', () => {
  test('is on for a new account; turned off, it asks first, makes public entries private and locks the public choice', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, initialEntries: [MINE, SAMS] });
    await page.goto('/profile');

    const toggle = page.getByRole('switch', { name: 'Share in the public feed' });
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await toggle.click();
    const dialog = page.getByRole('alertdialog', { name: 'Stop sharing in the public feed?' });
    await expect(dialog).toContainText('Every public entry becomes private');
    expect(await axeViolations(page, '[role="alertdialog"]')).toEqual([]);
    await dialog.getByRole('button', { name: 'Stop sharing' }).click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('status').filter({ hasText: '1 public entry is now private.' })).toBeAttached();
    expect(state.followApproval.publicFeed).toBe(false);
    expect(state.entries.find((saved) => saved.id === MINE.id)?.visibility).toBe('private');
    expect(state.entries.find((saved) => saved.id === SAMS.id)?.visibility).toBe('public');

    // The journal no longer offers to make an entry public, and says why
    await page.goto('/journal');
    await expect(page.getByText(MINE.content)).toBeVisible();
    await expect(page.getByTitle('Share in the public feed is off in your profile, so entries cannot be made public.').first()).toBeDisabled();

    // The writer still reads the feed, which says why none of their entries is in it
    await page.goto('/feed');
    await expect(page.getByText(SAMS.content)).toBeVisible();
    await expect(page.getByRole('note')).toContainText('You are not sharing in the public feed');
    await expect(page.getByRole('button', { name: /Like/ }).first()).toBeEnabled();
  });

  test('turns back on in French without making anything public again', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr' },
      followApproval: { publicFeed: false },
      initialEntries: [entry(1, 'Une promenade gardée pour moi', { visibility: 'private' })],
    });
    await page.goto('/feed');
    await expect(page.getByRole('note')).toContainText('Vous ne partagez pas dans le fil public');

    await page.goto('/profile');
    const toggle = page.getByRole('switch', { name: 'Partager dans le fil public' });
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('status').filter({ hasText: 'Vos entrées restent privées' })).toBeAttached();
    expect(state.followApproval.publicFeed).toBe(true);
    expect(state.entries[0].visibility).toBe('private');

    await page.goto('/feed');
    await expect(page.getByRole('heading', { level: 1, name: 'Fil public' })).toBeVisible();
    await expect(page.getByText('Vous ne partagez pas dans le fil public')).toHaveCount(0);
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`keeps the switch and the feed's note accessible in the ${theme} theme`, async ({ page }) => {
      await setupMockApp(page, {
        startAuthenticated: true,
        config: { theme },
        followApproval: { publicFeed: false },
        initialEntries: [SAMS],
      });
      await page.goto('/profile');
      await expect(page.getByRole('switch', { name: 'Share in the public feed' })).toBeVisible();
      expect(await axeViolations(page, '.profile-section:has([name="publicFeed"]), .profile-section:has(#profile-default-comment-policy)')).toEqual([]);

      await page.goto('/feed');
      await expect(page.getByRole('note')).toBeVisible();
      expect(await axeViolations(page, '.feed-page')).toEqual([]);
    });
  }
});
