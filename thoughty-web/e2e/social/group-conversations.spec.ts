import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import type { MockConversation } from '../support/mockApp.routes.messages';
import type { MockEntry } from '../support/mockApp.shared';
import { goToView, navGroupButton } from '../support/navigation';

const publicEntry = (id: number, userId: number, authorUsername: string): MockEntry => ({
  id,
  userId,
  authorUsername,
  date: `2026-07-${String(10 + id).padStart(2, '0')}`,
  index: 1,
  content: `${authorUsername} writes in public`,
  format: 'plain',
  tags: [],
  visibility: 'public',
});

const writer = (id: number, username: string) => ({ id, username, avatarUrl: null, followedAt: '2026-07-01T12:00:00.000Z' });
const person = (id: number, username: string) => ({ id, username, avatarUrl: null });

/** Maya, lena and noa follow the reader back; omar does not. */
const WRITERS = {
  initialEntries: [
    { id: 50, date: '2026-07-20', index: 1, title: 'River walk', content: 'River walk in the journal', format: 'plain' as const, tags: [], visibility: 'public' as const },
    publicEntry(1, 2, 'maya'),
    publicEntry(2, 3, 'omar'),
    publicEntry(3, 4, 'lena'),
    publicEntry(4, 5, 'noa'),
  ],
  followedUserIds: [2, 3, 4, 5],
  writers: { followers: [writer(2, 'maya'), writer(4, 'lena'), writer(5, 'noa')] },
};

/** A group lena made with the reader and maya; noa left it after writing. */
const lenasGroup = (readerId: number): MockConversation => ({
  id: 12,
  writer: null,
  group: { name: null, creatorId: 4, members: [person(4, 'lena'), person(2, 'maya')], formerMembers: [person(5, 'noa')] },
  lastReadMessageId: 20,
  messages: [
    { id: 20, senderId: readerId, body: 'Who is in for Sunday?', createdAt: '2026-11-27T08:00:00.000Z' },
    { id: 21, senderId: 5, body: 'Not me this time', createdAt: '2026-11-27T08:03:00.000Z' },
    { id: 22, senderId: 2, body: 'I am!', createdAt: '2026-11-27T08:05:00.000Z' },
  ],
});

async function signIn(page: Page, { language = 'en' as 'en' | 'fr', groups = [] as ((readerId: number) => MockConversation)[] } = {}) {
  const setup = await setupMockApp(page, { startAuthenticated: true, config: { language }, ...WRITERS });
  setup.state.messages.conversations.push(...groups.map((group) => group(setup.state.user.id)));
  setup.state.messages.nextMessageId = 100;
  setup.state.messages.nextConversationId = 30;
  return setup;
}

const axeViolations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

test.describe('group conversations', () => {
  test('makes a group of writers who follow back, then renames it and adds a member', async ({ page }) => {
    const { state } = await signIn(page);
    await page.goto('/journal');
    await goToView(page, 'Messages');

    await page.getByRole('button', { name: 'New group' }).click();
    const form = page.getByRole('form', { name: 'New group' });
    // Only the writers who follow the reader back can be put in it
    await expect(form.getByRole('checkbox')).toHaveCount(3);
    await expect(form.getByRole('checkbox', { name: 'omar' })).toHaveCount(0);
    expect(await axeViolations(page, '.messages-page')).toEqual([]);
    await form.getByRole('checkbox', { name: 'maya' }).check();
    await form.getByRole('button', { name: 'Create the group' }).click();
    await expect(form.getByRole('alert')).toHaveText('Choose at least 2 writers.');
    await form.getByRole('checkbox', { name: 'lena' }).check();
    await form.getByLabel('First message').fill('Walk on Sunday, both of you?');
    await form.getByRole('button', { name: 'Create the group' }).click();

    await expect(page).toHaveURL(/\/messages\?conversation=30$/);
    const thread = page.getByRole('region', { name: 'Group lena and maya' });
    await expect(thread.getByRole('log').getByRole('listitem')).toHaveText([/Walk on Sunday, both of you\?/]);
    // The thread's name follows the group's, so its members are found on the page
    const members = page.getByRole('region', { name: 'Members' });
    await expect(members.getByRole('listitem')).toHaveText(['Youmade the group', 'Llena', 'Mmaya']);
    await expect(page.getByRole('region', { name: 'Conversations' }).getByRole('button', { name: /lena and maya/ }))
      .toContainText('You: Walk on Sunday, both of you?');

    await members.getByRole('button', { name: 'Rename' }).click();
    await members.getByLabel('Group name').fill('Sunday walkers');
    await members.getByRole('button', { name: 'Save the name' }).click();
    await expect(page.getByRole('region', { name: 'Group Sunday walkers' })).toBeVisible();

    await members.getByLabel('Writer to add').selectOption({ label: 'noa' });
    await members.getByRole('button', { name: 'Add' }).click();
    await expect(members.getByRole('listitem')).toHaveText(['Youmade the group', 'Llena', 'Mmaya', 'Nnoa']);
    await expect(members.getByText(/already in this group/)).toBeVisible();
    expect(state.messages.conversations[0]?.group).toEqual(expect.objectContaining({ name: 'Sunday walkers', creatorId: state.user.id }));
    expect(await axeViolations(page, '.messages-page')).toEqual([]);
  });

  test('reads a group by who wrote each message, tells it once in the bell, and leaves it', async ({ page }) => {
    const { state } = await signIn(page, { groups: [lenasGroup] });
    await page.goto('/journal');
    await expect(navGroupButton(page, 'Social')).toHaveAccessibleDescription('2 unread messages');

    await page.getByRole('button', { name: 'Notifications, 1 new' }).click();
    const panel = page.getByRole('region', { name: 'Notifications', exact: true });
    await expect(panel.getByRole('listitem')).toHaveCount(1);
    const notification = panel.getByRole('button', { name: /2 new messages in lena and maya, the newest from maya/ });
    await expect(notification).toContainText('I am!');
    await notification.click();
    await expect(page).toHaveURL(/\/messages\?conversation=12$/);

    const thread = page.getByRole('region', { name: 'Group lena and maya' });
    await expect(thread.getByRole('log').getByRole('listitem')).toHaveText([/^Who is in for Sunday\?/, /^noaNot me this time/, /^mayaI am!/]);
    const members = thread.getByRole('region', { name: 'Members' });
    await expect(members.getByRole('listitem')).toHaveText(['You', 'Llenamade the group', 'Mmaya']);
    await expect(members.getByRole('button', { name: 'Rename' })).toHaveCount(0);
    await expect(members.getByLabel('Writer to add')).toHaveCount(0);

    await thread.getByLabel('Message to lena and maya').fill('Count me in');
    await thread.getByRole('button', { name: 'Send' }).click();
    await expect(thread.getByRole('log')).toContainText('Count me in');

    await members.getByRole('button', { name: 'Leave group' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Leave this group?' });
    await expect(dialog).toContainText('The messages you wrote stay with the other members, under your name.');
    expect(await axeViolations(page, '[role="alertdialog"]')).toEqual([]);
    await dialog.getByRole('button', { name: 'Leave group' }).click();
    await expect(page).toHaveURL(/\/messages$/);
    await expect(page.getByRole('region', { name: 'Conversations' })).toContainText('No conversations yet.');
    expect(state.messages.conversations).toEqual([]);
  });

  test('shares a public entry in a group from Discuss with someone', async ({ page }) => {
    const { state } = await signIn(page, { groups: [lenasGroup] });
    await page.goto('/journal');

    const card = page.locator('#entry-50');
    await card.getByRole('button', { name: 'Discuss this entry' }).click();
    await card.getByRole('menu', { name: 'Discuss this entry' }).getByRole('menuitem', { name: 'Discuss with someone' }).click();
    const dialog = page.getByRole('dialog', { name: 'Discuss with someone' });
    await dialog.getByRole('radio', { name: 'lena and maya' }).check();
    await dialog.getByLabel('Your message').fill('For you both');
    await dialog.getByRole('button', { name: 'Send and open the conversation' }).click();

    await expect(page).toHaveURL(/\/messages\?conversation=12$/);
    await expect(page.getByRole('region', { name: 'Group lena and maya' }).getByRole('log')).toContainText('Shared entry: “River walk”');
    expect(state.messages.conversations[0]?.messages.at(-1)).toEqual(expect.objectContaining({ body: 'For you both', entryId: 50 }));
  });

  test('works in French on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await signIn(page, { language: 'fr', groups: [lenasGroup] });
    await page.goto('/journal');
    await goToView(page, 'Messages', 'fr');

    await expect(page.getByRole('button', { name: 'Nouveau groupe' })).toBeVisible();
    await page.getByRole('region', { name: 'Conversations' }).getByRole('button', { name: /lena et maya/ }).click();
    const thread = page.getByRole('region', { name: 'Groupe lena et maya' });
    await expect(thread.getByRole('region', { name: 'Membres' }).getByRole('listitem')).toHaveText(['Vous', 'Llenaa créé le groupe', 'Mmaya']);
    await expect(thread.getByRole('button', { name: 'Quitter le groupe' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(await axeViolations(page, '.messages-page')).toEqual([]);

    await thread.getByRole('button', { name: 'Supprimer la conversation' }).click();
    await expect(page.getByRole('alertdialog')).toContainText('les autres membres les gardent');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Annuler' }).click();

    await thread.getByRole('button', { name: 'Toutes les conversations' }).click();
    await page.getByRole('button', { name: 'Nouveau groupe' }).click();
    const form = page.getByRole('form', { name: 'Nouveau groupe' });
    await expect(form).toContainText('jusqu’à 20 auteurs en tout avec vous');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(await axeViolations(page, '.messages-page')).toEqual([]);
  });
});
