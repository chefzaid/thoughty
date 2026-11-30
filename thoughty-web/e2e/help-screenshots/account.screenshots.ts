import type { Page } from '@playwright/test';

import { setupMockApp } from '../support/mockApp';
import type { SetupMockAppOptions } from '../support/mockApp.shared';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { DEMO_NOW, demoOptions, openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for privacy, security and the account (`npm run help:screenshots`): turning on
 * two-factor codes, the active sessions, an entry locked with the PIN, the privacy blur, and deleting the account.
 */

/** Three signed-in browsers: this one, signed in this morning, and two from earlier in the week. */
const SESSIONS = [
  { id: 41, current: true, createdAt: '2026-05-14T06:58:00.000Z', expiresAt: '2026-05-21T06:58:00.000Z' },
  { id: 38, current: false, createdAt: '2026-05-12T19:20:00.000Z', expiresAt: '2026-05-19T19:20:00.000Z' },
  { id: 35, current: false, createdAt: '2026-05-09T08:05:00.000Z', expiresAt: '2026-05-16T08:05:00.000Z' },
];

/**
 * Opens `path` as the demo writer after `prepare` has run on the mock (its routes added after the mock API's,
 * so they answer first; its state changed before the page reads it).
 */
async function openPrepared(
  page: Page,
  language: DemoLanguage,
  path: string,
  extra: SetupMockAppOptions,
  prepare: (mock: Awaited<ReturnType<typeof setupMockApp>>) => Promise<void>,
) {
  await page.clock.setFixedTime(DEMO_NOW);
  const mock = await setupMockApp(page, demoOptions(language, extra));
  await prepare(mock);
  await page.goto(path);
}

const settingRow = (page: Page, language: DemoLanguage, key: 'activeSessions') =>
  page.locator('.setting-row').filter({ has: page.getByText(label(language, key), { exact: true }) });

const SHOTS: Record<string, Shot> = {
  'two-factor-setup': async (page, language) => {
    await openDemo(page, language, '/profile');
    const section = page.locator('.two-factor-section:not(.pin-lock-section)');
    await section.getByRole('button', { name: label(language, 'enableTwoFactor') }).click();
    await expect(section.getByText(label(language, 'twoFactorSetupCodeSent'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'two-factor-setup', section, { padding: 12 });
  },
  'active-sessions': async (page, language) => {
    await openPrepared(page, language, '/profile', {}, async () => {
      await page.route('**/api/auth/sessions', (route) => (route.request().method() === 'GET'
        ? route.fulfill({ json: SESSIONS })
        : route.fallback()));
    });
    const row = settingRow(page, language, 'activeSessions');
    await expect(row.getByRole('row')).toHaveCount(SESSIONS.length + 1);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'active-sessions', row, { padding: 12 });
  },
  'locked-entry': async (page, language) => {
    const entries = demoOptions(language).initialEntries!.map((entry) => (entry.id === 2 ? { ...entry, isLocked: true } : entry));
    await openPrepared(page, language, '/journal?diary=1', { initialEntries: entries }, async ({ state }) => {
      state.contentLock.pin = '2468';
    });
    const card = entryCard(page, 2);
    await expect(card.getByRole('region', { name: label(language, 'lockedEntryLabel') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'locked-entry', card, { padding: 12 });
  },
  'privacy-blur': async (page, language) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDemo(page, language, '/journal?diary=1');
    const card = entryCard(page, 2);
    await expect(card).toBeVisible();
    const button = page.getByRole('navigation').getByRole('button', { name: label(language, 'privacyBlur') });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'privacy-blur', card, { padding: 12 });
  },
  'delete-account': async (page, language) => {
    await openDemo(page, language, '/profile');
    const section = page.locator('.delete-account-section');
    await section.getByRole('button', { name: label(language, 'deleteAccount') }).click();
    await expect(section.getByText(label(language, 'deleteAccountWarning'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'delete-account', section, { padding: 12 });
  },
};

describeShots(SHOTS);
