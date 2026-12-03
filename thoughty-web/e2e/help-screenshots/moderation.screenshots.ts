import { getPublicPathForView } from '../../src/types/navigation';

import type { SetupMockAppOptions } from '../support/mockApp.shared';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { walkTitle, type DemoLanguage } from './demoJournal';
import { openSocial, ROBINS_PUBLIC_ENTRY, WRITERS } from './demoSocial';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for moderation and reporting (`npm run help:screenshots`), over the social demo
 * (`demoSocial.ts`): reporting Sam's entry from the feed, the notice a writer gets when an admin asks them to make
 * an entry private, the contact form opened to appeal it, and an admin's moderation page with one report.
 */

type Moderation = NonNullable<SetupMockAppOptions['moderation']>;

const WORDS = {
  en: {
    note: 'Same message under several entries today.',
    reported: 'Free followers for everyone who visits my page today! Link in my name.',
    rationale: 'Promotes an outside page for followers: unwanted advertising.',
  },
  fr: {
    note: 'Le même message sous plusieurs entrées aujourd’hui.',
    reported: 'Des abonnés gratuits pour tous ceux qui visitent ma page aujourd’hui ! Lien dans mon nom.',
    rationale: 'Promeut une page extérieure pour gagner des abonnés : publicité non désirée.',
  },
  es: {
    note: 'El mismo mensaje debajo de varias entradas hoy.',
    reported: '¡Seguidores gratis para todos los que visiten mi página hoy! Enlace en mi nombre.',
    rationale: 'Promociona una página externa para ganar seguidores: publicidad no deseada.',
  },
} as const;

/** The notice an admin's decision sends Robin about the walk by the river: make it private within a week. */
const notice = (title: string): NonNullable<SetupMockAppOptions['notifications']>[number] => ({
  id: 'moderation:3', type: 'moderation', createdAt: '2026-05-14T08:00:00.000Z', unread: true, actor: null,
  entry: { id: ROBINS_PUBLIC_ENTRY, date: '2026-05-13', index: 1, title },
  comment: null, conversation: null,
  moderation: { action: 'request_private', reason: 'other', deadline: '2026-05-21T21:59:59.000Z', until: null }, aiAccess: null, diary: null,
});

/** One open report, a spam entry by Ines, rated low by the AI pre-check. */
function openCase(language: DemoLanguage): Moderation['cases'] {
  return [{
    entry: {
      id: 206, date: '2026-05-14', title: null, content: WORDS[language].reported, format: 'plain', visibility: 'public',
      moderationStatus: 'visible', writer: { ...WRITERS.ines, sharingSuspendedUntil: null, sharingBanned: false },
    },
    reasons: [{ reason: 'spam', count: 2 }],
    reporterCount: 2,
    severity: 'low',
    aiResults: [
      { reason: 'spam', subject: 'entry', status: 'checked', severity: 'low', rationale: WORDS[language].rationale },
      // The second report came while the AI could not be reached
      { reason: 'spam', subject: 'entry', status: 'not_checked', severity: null, rationale: null },
    ],
    notes: [WORDS[language].note],
    firstReportedAt: '2026-05-14T07:30:00.000Z',
    aiChat: null,
  }];
}

const SHOTS: Record<string, Shot> = {
  'report-dialog': async (page, language) => {
    await openSocial(page, language, '/feed');
    const entry = page.locator('.feed-entry').filter({ hasText: WRITERS.sam.username }).first();
    await entry.locator('.feed-writer-menu-button').click();
    await entry.getByRole('menuitem', { name: label(language, 'reportEntry') }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('radio', { name: label(language, 'reportReasonSpam') }).check();
    const note = dialog.getByLabel(label(language, 'reportNoteLabel'));
    await note.fill(WORDS[language].note);
    await note.blur();
    await page.mouse.move(0, 0);
    // Inside its rounded corners: they show the blurred page behind, which is not drawn the same from run to run
    await saveHelpScreenshot(page, language, 'report-dialog', dialog, { padding: -5 });
  },
  'moderation-notice': async (page, language) => {
    await openSocial(page, language, '/journal?diary=1', { notifications: [notice(walkTitle(language))], conversations: [] });
    const bell = page.locator('.nav-notifications-btn');
    await expect(page.locator('.nav-notifications-badge')).toBeVisible();
    await bell.click();
    const panel = page.locator('.nav-notifications-panel');
    await expect(panel.getByRole('link', { name: label(language, 'notificationModerationAppeal') })).toBeVisible();
    await page.mouse.move(0, 0);
    // The list alone: the page under it shows through at its edges
    await saveHelpScreenshot(page, language, 'moderation-notice', panel, { padding: 4 });
  },
  'contact-appeal': async (page, language) => {
    await openSocial(page, language, `${getPublicPathForView('contact', language)}?topic=appeal`);
    const form = page.locator('.contact-form');
    await expect(form.getByText(label(language, 'contactAppealNote'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'contact-appeal', form, { padding: 12 });
  },
  'moderation-page': async (page, language) => {
    await openSocial(page, language, '/admin/moderation', { moderation: { isAdmin: true, cases: openCase(language) } });
    const card = page.locator('.moderation-case').first();
    await expect(card).toContainText(WORDS[language].rationale);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'moderation-page', card, { padding: 12 });
  },
};

describeShots(SHOTS);
