import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';

/** Maya and lena follow the reader back; omar does not. The reader owns Work (default) and Personal. */
const writer = (id: number, username: string) => ({ id, username, avatarUrl: null, followedAt: '2026-07-01T12:00:00.000Z' });
const at = '2026-11-01T09:00:00.000Z';
const own: MockEntry = { id: 10, date: '2026-11-20', index: 1, title: 'Sunday lunch', content: 'Sunday lunch at grandma', tags: ['family'], visibility: 'private', diaryId: 2 };
const mayas: MockEntry = {
  id: 11, userId: 2, authorUsername: 'maya', date: '2026-11-21', index: 1, title: 'Kite day', content: 'The kids flew a kite', tags: ['family'], visibility: 'private', diaryId: 7,
};
const family = {
  id: 7, userId: 2, name: 'Family', icon: '🏡', color: null, visibility: 'private' as const, isDefault: false, position: 0, goalType: null,
  goalTarget: null, defaultTemplateId: null, isLocked: false, aiMode: 'on' as const, createdAt: at, coWriterCount: 1,
  owner: { id: 2, username: 'maya', avatarUrl: null }, joinedAt: at,
};

/** A public entry of each writer, which names them where the reader follows them. */
const publicEntry = (id: number, userId: number, authorUsername: string): MockEntry => ({
  id, userId, authorUsername, date: '2026-10-01', index: 1, content: `${authorUsername} in public`, tags: [], visibility: 'public',
});
const FEED = [publicEntry(91, 2, 'maya'), publicEntry(92, 3, 'omar'), publicEntry(93, 4, 'lena')];

const SOCIAL: SetupMockAppOptions = {
  startAuthenticated: true,
  followedUserIds: [2, 3, 4],
  writers: { followers: [writer(2, 'maya'), writer(4, 'lena')] },
};

const signIn = (page: Page, language: 'en' | 'fr', extra: SetupMockAppOptions = {}) =>
  setupMockApp(page, { ...SOCIAL, config: { language }, ...extra, initialEntries: [...FEED, ...(extra.initialEntries ?? [own])] });

const axeViolations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

test.describe('Shared diaries', () => {
  test('the owner invites a mutual follower, sees the invite, cancels it, and removes a co-writer once confirmed', async ({ page }) => {
    const { state } = await signIn(page, 'en');
    await page.goto('/diaries');

    const card = page.locator('.diary-card').filter({ hasText: 'Personal' });
    await card.getByRole('button', { name: 'Personal: Share' }).click();
    const panel = card.getByRole('region', { name: 'Writers of Personal' });
    const choices = panel.getByLabel('Writer to invite');
    // Only the writers who follow the reader and whom they follow
    await expect(choices.getByRole('option')).toHaveText(['Choose a writer', 'lena', 'maya']);
    await choices.selectOption({ label: 'maya' });
    await panel.getByRole('button', { name: 'Invite' }).click();

    await expect(panel.getByRole('listitem').filter({ hasText: 'maya' })).toContainText('Invited');
    await expect(panel.getByRole('listitem').filter({ hasText: 'TestUser (you)' })).toContainText('Owner');
    expect(await axeViolations(page, '.diary-manager')).toEqual([]);

    await panel.getByRole('button', { name: 'Cancel invite' }).click();
    await expect(panel.getByRole('listitem').filter({ hasText: 'maya' })).toHaveCount(0);

    // Lena accepted: removing her asks first, saying her entries stay with the reader
    await choices.selectOption({ label: 'lena' });
    await panel.getByRole('button', { name: 'Invite' }).click();
    state.sharedDiaries.members[2] = state.sharedDiaries.members[2]!.map((member) => ({ ...member, status: 'active' }));
    await page.reload();
    await page.locator('.diary-card').filter({ hasText: 'Personal' }).getByRole('button', { name: 'Personal: Share' }).click();
    await expect(page.locator('.diary-card').filter({ hasText: 'Personal' }).getByRole('img', { name: 'Shared diary' })).toBeVisible();
    await page.getByRole('button', { name: 'Remove' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('lena will no longer see or write in Personal. The entries they wrote stay in it, as yours, and become private.');
    await dialog.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByRole('region', { name: 'Writers of Personal' }).getByRole('listitem').filter({ hasText: 'lena' })).toHaveCount(0);
  });

  test('an invitee accepts from the bell, writes and edits in the shared diary, and sees who wrote and changed each entry', async ({ page }) => {
    await signIn(page, 'en', {
      initialEntries: [own, mayas],
      initialRevisions: { 11: [{ id: 1, entryId: 11, content: 'Kites', tags: [], date: '2026-11-21', format: 'plain', visibility: 'private', createdAt: at, editedBy: { id: 4, username: 'lena', avatarUrl: null } }] },
      sharedDiaries: { invites: [{ diary: { id: 7, name: 'Family', icon: '🏡', color: null }, owner: family.owner, invitedAt: at }] },
      notifications: [{
        id: 'diaryInvite:7', type: 'diaryInvite', createdAt: at, unread: true, actor: family.owner, entry: null, comment: null,
        conversation: null, moderation: null, aiAccess: null, diary: { id: 7, name: 'Family', icon: '🏡' },
      }],
    });
    await page.goto('/journal');

    await page.locator('.nav-notifications-btn').click();
    const panel = page.locator('.nav-notifications-panel');
    await expect(panel).toContainText('maya invited you to write in 🏡 Family');
    expect(await axeViolations(page, '.nav-notifications-panel')).toEqual([]);
    await panel.getByRole('button', { name: 'Accept' }).click();
    await expect(panel.getByRole('status')).toHaveText('Accept ✓');
    await page.keyboard.press('Escape');

    const tab = page.getByRole('button', { name: /Family/ }).first();
    await expect(tab).toHaveAttribute('title', 'Family · Shared diary');
    await tab.click();
    const card = page.locator('#entry-11');
    await expect(card).toContainText('Written by maya');
    await expect(card.getByRole('img', { name: 'Only maya can change who reads this entry' })).toBeVisible();
    await expect(card.getByTitle('Pin entry')).toHaveCount(0);

    await card.getByTitle('Edit').click();
    await expect(card.getByTitle('Private')).toHaveCount(0);
    await card.locator('textarea').first().fill('The kids flew a kite, and so did I');
    await card.getByRole('button', { name: 'Save' }).click();
    await expect(card).toContainText('The kids flew a kite, and so did I');

    await card.getByLabel('More actions').click();
    await card.getByTitle('View history').click();
    await expect(card).toContainText('Changed by lena');
    await expect(card).toContainText('Changed by TestUser');
    expect(await axeViolations(page, '#entry-11')).toEqual([]);
  });

  test('a co-writer leaves from Manage Diaries in French, told first that their entries stay with the owner', async ({ page }) => {
    const { state } = await signIn(page, 'fr', { initialEntries: [own, mayas], sharedDiaries: { sharedWithMe: [family] } });
    await page.goto('/diaries');

    const shared = page.getByRole('heading', { name: 'Partagés avec vous' }).locator('..');
    await expect(shared).toContainText('Appartient à maya');
    await shared.getByRole('button', { name: 'Quitter' }).click();
    const question = page.getByRole('region', { name: 'Quitter Family ?' });
    await expect(question).toContainText('Les entrées que vous avez écrites dans Family y restent, à maya, et vous ne les verrez plus.');
    await expect(question.getByRole('button', { name: 'Exporter mes entrées' })).toBeVisible();
    expect(await axeViolations(page, '.diary-manager')).toEqual([]);

    await question.getByRole('button', { name: 'Quitter' }).click();
    await expect(page.getByRole('heading', { name: 'Partagés avec vous' })).toHaveCount(0);
    expect(state.sharedDiaries.sharedWithMe).toEqual([]);
  });

  test('shows the invite and the shared diary in French, and nothing of them while shared diaries are off', async ({ page }) => {
    await signIn(page, 'fr', {
      initialEntries: [own, mayas],
      sharedDiaries: { sharedWithMe: [family], invites: [{ diary: { id: 9, name: 'Voyage', icon: '✈️', color: null }, owner: family.owner, invitedAt: at }] },
    });
    await page.goto('/diaries');
    await expect(page.getByText('maya vous invite à écrire dans ✈️ Voyage')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Accepter' })).toBeVisible();
    await page.goto('/journal?diary=7');
    await expect(page.locator('#entry-11')).toContainText('Écrit par maya');
    await expect(page.locator('#entry-10')).toHaveCount(0);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupMockApp(page, { ...SOCIAL, config: { language: 'fr' }, initialEntries: [own, mayas], sharedDiaries: { sharedWithMe: [family] }, featureFlags: { sharedDiaries: false } });
    await page.goto('/diaries');
    await expect(page.getByRole('heading', { name: 'Gérer les journaux' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Partager$/ })).toHaveCount(0);
    await expect(page.getByText('Partagés avec vous')).toHaveCount(0);
    await page.goto('/journal');
    await expect(page.getByRole('button', { name: /Family/ })).toHaveCount(0);
  });
});
