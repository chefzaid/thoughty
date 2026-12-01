import type { Page } from '@playwright/test';

import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';
import { setupMockApp } from '../support/mockApp';
import { goToView } from '../support/navigation';

const axeViolations = async (page: Page, selector = '.admin-page') => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include(selector)
    .analyze();
  return results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
};

const WRITERS = [
  { id: 7, username: 'maya', aiDisabledAt: null },
  { id: 8, username: 'lena', aiDisabledAt: '2026-11-28T10:00:00.000Z' },
];
const LENA_OFF = { id: 8, username: 'lena', aiDisabledAt: '2026-11-28T10:00:00.000Z', note: 'Scripted requests all night', disabledBy: 'owner' };

test.describe('Admin › AI access', () => {
  test('finds a writer, turns AI off with a required note, and back on from the list', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      moderation: { isAdmin: true, ai: { writers: WRITERS, disabled: [LENA_OFF] } },
    });
    await page.goto('/journal');
    await goToView(page, 'AI access');

    const list = page.getByRole('region', { name: 'Writers with AI off' });
    await expect(list).toContainText('owner: “Scripted requests all night”');
    const find = page.getByRole('region', { name: 'Find a writer' });
    await find.getByRole('button', { name: 'Find' }).click();
    await expect(find.getByRole('alert')).toHaveText('Enter a username or an id.');
    await find.getByRole('textbox', { name: 'Username or id' }).fill('nobody');
    await find.getByRole('button', { name: 'Find' }).click();
    await expect(find.getByRole('alert')).toHaveText('No writer has this username or id.');
    await find.getByRole('textbox', { name: 'Username or id' }).fill('MAYA');
    await find.getByRole('button', { name: 'Find' }).click();
    await expect(find).toContainText('Id 7 · AI on');
    expect(await axeViolations(page)).toEqual([]);

    await find.getByRole('button', { name: 'Turn AI off' }).click();
    const note = find.getByRole('textbox', { name: 'Why (required)' });
    await expect(note).toBeFocused();
    await find.getByRole('button', { name: 'Turn AI off' }).click();
    await expect(find.getByRole('alert')).toHaveText('Write a note that says why.');
    expect(await axeViolations(page)).toEqual([]);
    await note.fill('Hundreds of rephrasings an hour');
    await find.getByRole('button', { name: 'Turn AI off' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('AI is off for maya.');
    await expect(find).toContainText('AI off since');
    await expect(list.getByRole('listitem')).toHaveCount(2);

    const lena = list.getByRole('listitem').filter({ hasText: 'lena' });
    await lena.getByRole('button', { name: 'Turn AI back on' }).click();
    await lena.getByRole('textbox', { name: 'Why (required)' }).fill('Talked it through');
    await lena.getByRole('button', { name: 'Turn AI back on' }).click();
    await expect(page.locator('.admin-notice')).toHaveText('AI is back on for lena.');
    await expect(list.getByRole('listitem')).toHaveCount(1);
    expect(state.moderation.ai.accessChanges).toEqual([
      { writerId: 7, enabled: false, note: 'Hundreds of rephrasings an hour' },
      { writerId: 8, enabled: true, note: 'Talked it through' },
    ]);
  });

  test('in French and light, at a phone’s width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr', theme: 'light' },
      moderation: { isAdmin: true, ai: { writers: WRITERS, disabled: [LENA_OFF] } },
    });
    await page.goto('/journal');
    await goToView(page, 'Accès à l’IA', 'fr');

    const list = page.getByRole('region', { name: 'Auteurs dont l’IA est désactivée' });
    await expect(list).toContainText('owner : « Scripted requests all night »');
    await list.getByRole('button', { name: 'Réactiver l’IA' }).click();
    await expect(list.getByRole('textbox', { name: 'Pourquoi (obligatoire)' })).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('tells the writer in the bell and refuses their AI requests while it is off, in English and French', async ({ page }) => {
    const notice = (id: number, enabled: boolean, createdAt: string) => ({
      id: `aiAccess:${id}`, type: 'aiAccess' as const, createdAt, unread: true, actor: null, entry: null, comment: null,
      conversation: null, moderation: null, aiAccess: { enabled }, diary: null,
    });
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      notifications: [notice(2, false, '2026-11-30T09:00:00.000Z')],
      moderation: { ai: { selfDisabled: true } },
    });
    await page.goto('/journal');

    await page.getByRole('button', { name: 'Notifications, 1 new' }).click();
    const panel = page.getByRole('region', { name: 'Notifications' });
    await expect(panel).toContainText('An admin turned AI features off for your account. Everything else works as usual.');
    await expect(panel.getByRole('link', { name: 'What this means' })).toHaveAttribute('href', '/help/troubleshooting/ai-not-available');
    expect(await axeViolations(page, '.nav-notifications-panel')).toEqual([]);
    await page.keyboard.press('Escape');

    await page.getByPlaceholder("What's on your mind?").fill('this draft need polish');
    await page.getByRole('button', { name: 'Rephrase', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveText('An admin turned AI features off for your account. Everything else works as usual.');
    await expect(page.getByPlaceholder("What's on your mind?")).toHaveValue('this draft need polish');

    await page.goto('/profile');
    await expect(page.getByText('AI turned off for your account')).toBeVisible();
    await expect(page.getByText('An admin turned AI features off for your account: AI requests are refused')).toBeVisible();

    // In French, and back on
    state.moderation.ai.selfDisabled = false;
    state.config.language = 'fr';
    state.notifications = [notice(3, true, '2026-11-30T10:00:00.000Z'), notice(2, false, '2026-11-30T09:00:00.000Z')];
    await page.goto('/journal');
    await page.getByRole('button', { name: /^Notifications, 2/ }).click();
    const panelFr = page.getByRole('region', { name: 'Notifications' });
    await expect(panelFr).toContainText('Les fonctions d’IA sont réactivées pour votre compte.');
    await expect(panelFr.getByRole('link', { name: 'Ce que cela signifie' })).toHaveAttribute('href', '/fr/help/troubleshooting/ai-not-available');
    expect(await axeViolations(page, '.nav-notifications-panel')).toEqual([]);
  });
});
