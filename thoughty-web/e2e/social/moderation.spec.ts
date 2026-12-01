import type { Page } from '@playwright/test';

import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import { goToView } from '../support/navigation';
import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';

const THEIRS: MockEntry = {
  id: 11,
  userId: 2,
  authorUsername: 'Maya',
  date: '2026-11-19',
  index: 1,
  content: 'Bring something heavy to the square',
  format: 'plain',
  tags: [],
  visibility: 'public',
};

type ModerationCase = NonNullable<NonNullable<SetupMockAppOptions['moderation']>['cases']>[number];

const reportedCase = (id: number, content: string, severity: ModerationCase['severity']): ModerationCase => ({
  entry: {
    id,
    date: '2026-11-19',
    title: null,
    content,
    format: 'plain',
    visibility: 'public',
    moderationStatus: 'visible',
    writer: { id: 2, username: 'Maya', sharingSuspendedUntil: null, sharingBanned: false },
  },
  reasons: [{ reason: 'violence', count: 2 }],
  reporterCount: 2,
  severity,
  aiResults: [
    { reason: 'violence', subject: 'entry', status: 'checked', severity, rationale: 'A call to violence at a named place.' },
    { reason: 'violence', subject: 'entry', status: 'not_checked', severity: null, rationale: null },
  ],
  notes: ['It names a place'],
  firstReportedAt: '2026-11-28T09:00:00.000Z',
  aiChat: null,
});

const NOTICES: NonNullable<SetupMockAppOptions['notifications']> = [
  {
    id: 'moderation:4',
    type: 'moderation',
    createdAt: '2026-11-28T10:00:00.000Z',
    unread: true,
    actor: null,
    entry: { id: 10, date: '2026-11-20', index: 1, title: 'Out loud' },
    comment: null,
    conversation: null,
    moderation: { action: 'request_private', reason: 'violence', deadline: '2026-12-02T22:59:59.000Z', until: null }, aiAccess: null, diary: null,
  },
  {
    id: 'moderation:5',
    type: 'moderation',
    createdAt: '2026-11-28T09:00:00.000Z',
    unread: true,
    actor: null,
    entry: { id: 10, date: '2026-11-20', index: 1, title: 'Out loud' },
    comment: null,
    conversation: null,
    moderation: { action: 'suspend', reason: 'violence', deadline: null, until: '2026-12-29T22:59:59.000Z' }, aiAccess: null, diary: null,
  },
];

const axeViolations = async (page: Page, selector: string) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include(selector)
    .analyze();
  return results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));
};

test.describe('reporting and moderating shared entries', () => {
  test('reports an entry from the feed once, showing the support lines for self-harm', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, initialEntries: [THEIRS] });
    await page.goto('/feed');

    await page.getByRole('button', { name: 'More for Maya' }).click();
    await page.getByRole('menuitem', { name: 'Report this entry' }).click();
    // The dialog's name follows its heading, which says once the report is sent
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Report this entry by Maya');
    await expect(dialog).toContainText('Maya is never told who reported it.');
    await expect(dialog.getByRole('radio', { name: 'Violence or threats' })).toBeFocused();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);

    await dialog.getByRole('button', { name: 'Send report' }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Choose a reason.');
    await dialog.getByRole('radio', { name: 'Self-harm' }).check();
    await dialog.getByRole('textbox', { name: 'Anything the admin should know (optional)' }).fill('They sound alone');
    await dialog.getByRole('button', { name: 'Send report' }).click();

    await expect(dialog.getByRole('heading', { name: 'Report sent' })).toBeVisible();
    await expect(dialog.getByTestId('report-support-resources').getByRole('link', { name: '988' })).toHaveAttribute('href', 'tel:988');
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    expect(state.moderation.reports).toEqual([{ entryId: 11, reason: 'self_harm', note: 'They sound alone' }]);
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();

    // A second report of the same entry is refused, and says so
    await page.getByRole('button', { name: 'More for Maya' }).click();
    await page.getByRole('menuitem', { name: 'Report this entry' }).click();
    await dialog.getByRole('radio', { name: 'Spam' }).check();
    await dialog.getByRole('button', { name: 'Send report' }).click();
    await expect(dialog.getByRole('alert')).toContainText('You already reported this entry.');
  });

  test('reports an entry in French', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr' }, initialEntries: [THEIRS] });
    await page.goto('/feed');

    await page.getByRole('button', { name: 'Plus pour Maya' }).click();
    await page.getByRole('menuitem', { name: 'Signaler cette entrée' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Signaler cette entrée de Maya');
    await dialog.getByRole('radio', { name: 'Violence ou menaces' }).check();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await dialog.getByRole('button', { name: 'Envoyer le signalement' }).click();

    await expect(dialog).toHaveAccessibleName('Signalement envoyé');
    await expect(dialog.getByRole('status')).toHaveText('Merci. Un administrateur va examiner cette entrée.');
    await expect(dialog.getByTestId('report-support-resources')).toHaveCount(0);
    expect(state.moderation.reports).toEqual([{ entryId: 11, reason: 'violence', note: null }]);
  });

  test('lets an admin review the queue and uphold a case with the actions chosen', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      moderation: {
        isAdmin: true,
        cases: [reportedCase(11, 'Bring something heavy to the square', 'high'), reportedCase(12, 'Buy cheap pills here', 'low')],
      },
    });
    await page.goto('/journal');
    await goToView(page, 'Moderation');

    await expect(page.getByRole('heading', { name: 'Moderation', level: 1 })).toBeVisible();
    const first = page.getByRole('article').first();
    await expect(first).toContainText('Bring something heavy to the square');
    await expect(first).toContainText('Reported by 2 readers');
    await expect(first).toContainText('A call to violence at a named place.');
    await expect(first).toContainText('It names a place');
    expect(await axeViolations(page, '.moderation-page')).toEqual([]);

    await first.getByRole('checkbox', { name: 'Ask the writer to make it private' }).check();
    await first.getByLabel('By').fill('2099-12-02');
    await first.getByRole('checkbox', { name: 'Suspend the writer from sharing' }).check();
    await first.getByLabel('Until').fill('2099-12-29');
    await first.getByRole('checkbox', { name: 'Ban the writer from sharing for good' }).check();
    await first.getByRole('button', { name: 'Uphold' }).click();
    await expect(first.getByRole('alert')).toHaveText('Choose a suspension or a ban, not both.');
    await first.getByRole('checkbox', { name: 'Ban the writer from sharing for good' }).uncheck();
    await first.getByRole('button', { name: 'Uphold' }).click();

    await expect(page.getByRole('status').filter({ hasText: 'Decision saved for the entry by Maya.' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(1);
    expect(state.moderation.decisions).toEqual([
      expect.objectContaining({ entryId: 11, outcome: 'uphold', reason: 'violence', privateBy: expect.any(String), suspendUntil: expect.any(String) }),
    ]);
    expect(state.moderation.decisions[0]).not.toHaveProperty('ban');
  });

  test('dismisses a case in French, and keeps the page from anyone but an admin', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr' },
      moderation: { isAdmin: true, cases: [reportedCase(12, 'Achetez ici', 'low')] },
    });
    await page.goto('/journal');
    await goToView(page, 'Modération', 'fr');

    const card = page.getByRole('article');
    await expect(card).toContainText('Gravité faible');
    expect(await axeViolations(page, '.moderation-page')).toEqual([]);
    await card.getByRole('radio', { name: 'Classer les signalements' }).check();
    await card.getByRole('button', { name: 'Classer' }).click();
    await expect(page.getByText('Aucun signalement ouvert. Rien n’attend de décision.')).toBeVisible();
    expect(state.moderation.decisions).toEqual([{ entryId: 12, outcome: 'dismiss' }]);

    // Someone who is not an admin finds no Admin group in the navigation, and the API refuses the queue, which the
    // page's old address still opens
    state.moderation.isAdmin = false;
    await page.goto('/moderation');
    await expect(page).toHaveURL(/\/admin\/moderation$/);
    await expect(page.getByRole('alert')).toContainText('Seul un administrateur peut faire cela.');
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Social', exact: true })).toBeVisible();
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Administration', exact: true })).toHaveCount(0);
  });

  test('tells the writer of each decision in the bell, with a way to appeal by message', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, notifications: NOTICES });
    await page.goto('/journal');

    await page.getByRole('button', { name: 'Notifications, 2 new' }).click();
    const panel = page.getByRole('region', { name: 'Notifications' });
    await expect(panel).toContainText('An admin asks you to make “Out loud” private by December');
    await expect(panel).toContainText('If it is still shared then, it will be hidden from the feed. Reason: Violence or threats.');
    await expect(panel).toContainText('An admin suspended your sharing until December 29, 2026');
    await expect(panel).toContainText('Your private journal is not affected.');
    expect(await axeViolations(page, '.nav-notifications-panel')).toEqual([]);

    await panel.getByRole('link', { name: 'Appeal this decision' }).first().click();
    await expect(page).toHaveURL(/\/contact\?topic=appeal$/);
    const form = page.getByRole('form', { name: 'Send a message' });
    await expect(form).toContainText('You are appealing a moderation decision.');
    await form.getByRole('textbox', { name: 'Name' }).fill('Test User');
    await form.getByRole('textbox', { name: 'Message' }).fill('My entry “Out loud” was a song lyric, not a threat.');
    await form.getByRole('button', { name: 'Send message' }).click();
    await expect(form.getByRole('status')).toContainText('Thank you');
    expect(state.contact.sent).toEqual([expect.objectContaining({ topic: 'appeal' })]);
  });

  test('tells the writer in French, and leads the appeal to the French Contact page', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr' }, notifications: NOTICES });
    await page.goto('/journal');

    await page.getByRole('button', { name: 'Notifications, 2 nouvelles' }).click();
    const panel = page.getByRole('region', { name: 'Notifications' });
    await expect(panel).toContainText('Un administrateur vous demande de rendre « Out loud » privée d’ici le');
    await expect(panel).toContainText('Raison : Violence ou menaces.');
    expect(await axeViolations(page, '.nav-notifications-panel')).toEqual([]);
    await panel.getByRole('link', { name: 'Contester cette décision' }).first().click();
    await expect(page).toHaveURL(/\/fr\/contact\?topic=appeal$/);
    await expect(page.getByText('Vous contestez une décision de modération.')).toBeVisible();
  });
});
