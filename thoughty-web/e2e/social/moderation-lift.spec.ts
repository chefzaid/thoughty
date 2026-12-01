import type { Page } from '@playwright/test';

import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import { goToView } from '../support/navigation';
import type { SetupMockAppOptions } from '../support/mockApp.shared';

type RestrictedWriter = NonNullable<NonNullable<SetupMockAppOptions['moderation']>['restrictedWriters']>[number];

const SUSPENDED: RestrictedWriter = {
  id: 2,
  username: 'Maya',
  sharingSuspendedUntil: '2099-12-29T22:59:59.000Z',
  sharingBannedAt: null,
  restrictionCase: {
    action: 'suspend',
    entryId: 11,
    entryDate: '2026-11-19',
    entryTitle: 'Out loud',
    reason: 'violence',
    decidedAt: '2026-11-28T10:00:00.000Z',
  },
};

const BANNED: RestrictedWriter = {
  id: 3,
  username: 'Lena',
  sharingSuspendedUntil: null,
  sharingBannedAt: '2026-11-27T10:00:00.000Z',
  restrictionCase: { ...SUSPENDED.restrictionCase!, action: 'ban', entryId: 12, entryTitle: null, reason: 'spam' },
};

const LIFTED: NonNullable<SetupMockAppOptions['notifications']> = [
  {
    id: 'moderation:9',
    type: 'moderation',
    createdAt: '2026-11-29T10:00:00.000Z',
    unread: true,
    actor: null,
    entry: null,
    comment: null,
    conversation: null,
    moderation: { action: 'lift', reason: null, deadline: null, until: null }, aiAccess: null, diary: null,
  },
];

const axeViolations = async (page: Page, selector: string) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include(selector)
    .analyze();
  return results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
};

test.describe('lifting a suspension or a ban', () => {
  test('lets an admin lift a restriction from the list of restricted writers, with a note', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      moderation: { isAdmin: true, restrictedWriters: [SUSPENDED, BANNED] },
    });
    await page.goto('/journal');
    await goToView(page, 'Moderation');

    const section = page.getByRole('region', { name: 'Restricted writers' });
    await expect(section).toContainText('Entries moderation hid or removed stay hidden: lifting does not bring them back.');
    const maya = section.getByRole('listitem', { name: 'Maya' });
    await expect(maya).toContainText('Sharing suspended until Dec 29, 2099');
    await expect(maya).toContainText('for “Out loud”. Reason: Violence or threats.');
    await expect(section.getByRole('listitem', { name: 'Lena' })).toContainText('Banned from sharing since Nov 27, 2026');
    expect(await axeViolations(page, '.moderation-page')).toEqual([]);

    await maya.getByRole('button', { name: 'Lift restriction' }).click();
    const note = maya.getByRole('textbox', { name: 'Why lift it (required)' });
    await expect(note).toBeFocused();
    await maya.getByRole('button', { name: 'Lift restriction' }).click();
    await expect(maya.getByRole('alert')).toHaveText('Write a note saying why.');
    expect(await axeViolations(page, '.moderation-page')).toEqual([]);
    await note.fill('Appeal by message upheld: a song lyric');
    await maya.getByRole('button', { name: 'Lift restriction' }).click();

    await expect(page.getByRole('status').filter({ hasText: 'Maya may share again.' })).toBeVisible();
    await expect(maya).toHaveCount(0);
    await expect(section.getByRole('listitem', { name: 'Lena' })).toBeVisible();
    expect(state.moderation.lifts).toEqual([{ writerId: 2, note: 'Appeal by message upheld: a song lyric' }]);
  });

  test('lifts a ban in French, and drops a writer another admin already lifted', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr' },
      moderation: { isAdmin: true, restrictedWriters: [BANNED, SUSPENDED] },
    });
    await page.goto('/journal');
    await goToView(page, 'Modération', 'fr');

    const section = page.getByRole('region', { name: 'Auteurs restreints' });
    await expect(section).toContainText('lever la restriction ne les rétablit pas');
    const lena = section.getByRole('listitem', { name: 'Lena' });
    await expect(lena).toContainText('Exclu des partages depuis le');
    await expect(lena).toContainText('pour l’entrée du 19 novembre 2026. Raison : Spam.');
    expect(await axeViolations(page, '.moderation-page')).toEqual([]);
    await lena.getByRole('button', { name: 'Lever la restriction' }).click();
    await lena.getByRole('textbox', { name: 'Pourquoi la lever (obligatoire)' }).fill('Exclusion par erreur');
    expect(await axeViolations(page, '.moderation-page')).toEqual([]);
    await lena.getByRole('button', { name: 'Lever la restriction' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Lena peut de nouveau partager.' })).toBeVisible();
    expect(state.moderation.lifts).toEqual([{ writerId: 3, note: 'Exclusion par erreur' }]);

    // Another admin lifted Maya meanwhile: the API finds nothing to lift, and the page says so
    state.moderation.restrictedWriters = [];
    const maya = section.getByRole('listitem', { name: 'Maya' });
    await maya.getByRole('button', { name: 'Lever la restriction' }).click();
    await maya.getByRole('textbox').fill('Appel accepté');
    await maya.getByRole('button', { name: 'Lever la restriction' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Cet auteur peut déjà partager' })).toBeVisible();
    await expect(section).toContainText('Aucun auteur n’a de partages suspendus ou exclus.');
  });

  test('tells the writer their sharing is restored, with nothing to appeal', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, notifications: LIFTED });
    await page.goto('/journal');

    await page.getByRole('button', { name: 'Notifications, 1 new' }).click();
    const panel = page.getByRole('region', { name: 'Notifications' });
    await expect(panel).toContainText('Your public sharing is restored. Entries hidden by moderation stay hidden.');
    await expect(panel.getByRole('link', { name: 'Appeal this decision' })).toHaveCount(0);
    expect(await axeViolations(page, '.nav-notifications-panel')).toEqual([]);
  });

  test('tells the writer their sharing is restored in French', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr' }, notifications: LIFTED });
    await page.goto('/journal');

    await page.getByRole('button', { name: 'Notifications, 1 nouvelle' }).click();
    const panel = page.getByRole('region', { name: 'Notifications' });
    await expect(panel).toContainText('Vos partages publics sont rétablis. Les entrées masquées par la modération le restent.');
    await expect(panel.getByRole('link', { name: 'Contester cette décision' })).toHaveCount(0);
    expect(await axeViolations(page, '.nav-notifications-panel')).toEqual([]);
  });
});
