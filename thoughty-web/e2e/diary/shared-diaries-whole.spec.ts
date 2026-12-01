import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import { mockDiary } from '../support/mockApp.diaries';
import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';

/**
 * Shared diaries, slice 4 (ADR 0026): Stats and Import/Export list the diaries shared with the writer; Stats of a
 * shared diary count it whole, with each writer's share; its owner exports it and makes its book whole (no AI
 * writes it), a co-writer their own entries of it; Manage Diaries says which of its settings are its owner's.
 * maya owns Family (7), shared with the reader, TestUser; the reader owns Garden (3), shared with maya.
 */
const at = '2026-11-01T09:00:00.000Z';
const maya = { id: 2, username: 'maya', avatarUrl: null };
const family = {
  id: 7, userId: 2, name: 'Family', icon: '🏡', color: null, visibility: 'private' as const, isDefault: false, position: 0, goalType: null,
  goalTarget: null, defaultTemplateId: null, isLocked: false, aiMode: 'ask' as const, createdAt: at, coWriterCount: 1, owner: maya, joinedAt: at,
};
const entry = (id: number, diaryId: number, content: string, extra: Partial<MockEntry> = {}): MockEntry => ({
  id, date: '2026-11-20', index: 1, content, tags: ['kite'], visibility: 'private', diaryId, ...extra,
});
const byMaya = { userId: 2, authorUsername: 'maya' };
const ENTRIES = [
  entry(11, 7, 'Maya flew the kite with the kids today', byMaya),
  entry(12, 7, 'Maya keeps this one locked', { ...byMaya, isLocked: true }),
  entry(13, 7, 'I mended the kite'),
  entry(14, 3, 'Maya watered the garden', byMaya),
  entry(15, 3, 'I planted tomatoes'),
  entry(16, 1, 'Work notes'),
];

const asMember = (language: 'en' | 'fr'): SetupMockAppOptions => ({
  startAuthenticated: true,
  config: { language },
  diaries: [
    mockDiary({ id: 1, name: 'Work', icon: '💼', isDefault: true }),
    mockDiary({ id: 3, name: 'Garden', icon: '🌱', position: 1 }),
  ],
  initialEntries: ENTRIES,
  sharedDiaries: {
    sharedWithMe: [family],
    members: {
      3: [
        { writer: { id: 1, username: 'TestUser', avatarUrl: null }, role: 'owner', status: 'active', invitedAt: at, joinedAt: at },
        { writer: maya, role: 'coWriter', status: 'active', invitedAt: at, joinedAt: at },
      ],
    },
  },
});

const axeViolations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

const WORDS = {
  en: {
    writers: 'Writers of Family',
    note: /These stats count every member’s entries of Family that you can read/,
    you: 'TestUser (you)',
    own: /Only your own entries of Family go into its exports and books/,
    imported: /Entries you import into Family are yours and start private/,
    whole: /You own Garden: its exports and books hold every member’s entries that you can read/,
    weave: 'Weave thoughts into flowing prose with AI',
    images: 'Include image attachments',
    setBy: 'maya chooses its AI (Ask each time) and its starting template. Your entries here start private.',
    sharedWithYou: 'Shared with you',
  },
  fr: {
    writers: 'Auteurs de Family',
    note: /Ces statistiques comptent les entrées de Family de tous ses membres que vous pouvez lire/,
    you: 'TestUser (vous)',
    own: /Seules vos propres entrées de Family entrent dans ses exports et ses livres/,
    imported: /Les entrées que vous importez dans Family sont les vôtres et commencent privées/,
    whole: /Vous êtes propriétaire de Garden : ses exports et ses livres contiennent les entrées de tous ses membres/,
    weave: "Tisser les pensées en prose fluide avec l'IA",
    images: 'Inclure les images jointes',
    setBy: 'maya choisit son IA (Demander à chaque fois) et son modèle de départ. Vos entrées y commencent privées.',
    sharedWithYou: 'Partagés avec vous',
  },
} as const;

test.describe('A shared diary as a whole', () => {
  for (const language of ['en', 'fr'] as const) {
    const words = WORDS[language];

    test(`Stats of a diary shared with the writer count it whole, with each writer’s share, never a locked entry (${language})`, async ({ page }) => {
      await setupMockApp(page, asMember(language));
      await page.goto('/stats?diary=7');

      const writers = page.getByRole('region', { name: words.writers });
      await expect(writers).toContainText(words.note);
      const rows = writers.getByRole('row');
      await expect(rows).toHaveCount(3);
      await expect(writers.getByRole('rowheader', { name: /maya/ })).toBeVisible();
      await expect(writers.getByRole('rowheader', { name: new RegExp(words.you.replace(/[()]/g, '\\$&')) })).toBeVisible();
      // maya's locked entry is not counted: one entry each
      await expect(rows.nth(1).getByRole('cell').first()).toHaveText('1');
      await expect(rows.nth(2).getByRole('cell').first()).toHaveText('1');
      expect(await axeViolations(page, '.stats-writers-card')).toEqual([]);

      // A diary of the writer's own that nobody shares names no writers
      await page.goto('/stats?diary=1');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('.stats-writers-card')).toHaveCount(0);
    });

    test(`Import/Export tells a co-writer their copy holds their own entries, and the owner theirs holds the diary whole, with no AI (${language})`, async ({ page }) => {
      await setupMockApp(page, asMember(language));
      await page.goto('/import-export?diary=7&section=export');
      const note = page.locator('.shared-diary-io-note');
      await expect(note).toContainText(words.own);
      await expect(note).toContainText(words.imported);
      // A co-writer's book of their own entries may still be woven by AI, as the diary's mode allows
      await page.goto('/import-export?diary=7&section=book');
      await expect(page.getByText(words.images)).toBeVisible();

      await page.goto('/import-export?diary=3&section=book');
      await expect(note).toContainText(words.whole);
      await expect(page.getByText(words.images)).toBeVisible();
      await expect(page.getByText(words.weave)).toHaveCount(0);
      expect(await axeViolations(page, '.shared-diary-io-note')).toEqual([]);
    });

    test(`Manage Diaries says which of a shared diary’s settings are its owner’s (${language})`, async ({ page }) => {
      await setupMockApp(page, asMember(language));
      await page.goto('/diaries');
      const shared = page.getByRole('region', { name: words.sharedWithYou });
      await expect(shared.getByText(words.setBy)).toBeVisible();
      expect(await axeViolations(page, '.shared-diaries')).toEqual([]);
    });
  }
});
