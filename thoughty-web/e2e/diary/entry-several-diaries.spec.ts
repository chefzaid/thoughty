import { readFile } from 'node:fs/promises';

import AxeBuilder from '../support/axe';
import { expect, test, type Page } from '../support/test';

import { setupMockApp } from '../support/mockApp';
import { mockDiary } from '../support/mockApp.diaries';
import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';

/**
 * An entry in several diaries (ADR 0027). TestUser writes in Work (1, default), Travel (2) and Family (3, shared with
 * sam); Vault (4) is locked. maya owns Garden (7), shared with TestUser, and shows her private entry there from a
 * diary of hers TestUser never reaches. The entry shows in each of its diaries, once in All Diaries; it is chosen from
 * its menu, the composer or the bulk bar; a shared diary says who will see it first; deleting a diary asks first, for
 * the entries only in it and for those also in other diaries; re-importing an export shows entries in their diaries again.
 */
const at = '2026-11-01T09:00:00.000Z';
const maya = { id: 2, username: 'maya', avatarUrl: null };
const garden = {
  id: 7, userId: 2, name: 'Garden', icon: '🌱', color: null, visibility: 'private' as const, isDefault: false, position: 0, goalType: null,
  goalTarget: null, defaultTemplateId: null, isLocked: false, aiMode: 'on' as const, createdAt: at, coWriterCount: 1, owner: maya, joinedAt: at,
};
const entry = (id: number, diaryId: number, content: string, extra: Partial<MockEntry> = {}): MockEntry => ({
  id, date: '2026-11-20', index: id % 10, content, tags: ['trip'], visibility: 'private', diaryId, ...extra,
});
const ENTRIES = [
  entry(21, 2, 'The coast at sunrise'),
  entry(22, 1, 'Quarterly review at work'),
  entry(23, 4, 'Kept in the vault', { alsoIn: [1] }),
  // maya's: homed in her private diary 9, shown in Garden; the locked one never reaches TestUser
  entry(31, 9, 'Maya’s walk among the beans', { userId: 2, authorUsername: 'maya', alsoIn: [7] }),
  entry(32, 9, 'Maya keeps this locked', { userId: 2, authorUsername: 'maya', alsoIn: [7], isLocked: true }),
];

const options = (language: 'en' | 'fr', entries: MockEntry[] = ENTRIES): SetupMockAppOptions => ({
  startAuthenticated: true,
  config: { language },
  diaries: [
    mockDiary({ id: 1, name: 'Work', icon: '💼', isDefault: true }),
    mockDiary({ id: 2, name: 'Travel', icon: '✈️', position: 1 }),
    mockDiary({ id: 3, name: 'Family', icon: '👪', position: 2 }),
    mockDiary({ id: 4, name: 'Vault', icon: '🔒', position: 3, isLocked: true }),
  ],
  initialEntries: entries,
  sharedDiaries: {
    sharedWithMe: [garden],
    members: {
      3: [
        { writer: { id: 1, username: 'TestUser', avatarUrl: null }, role: 'owner', status: 'active', invitedAt: at, joinedAt: at },
        { writer: { id: 5, username: 'sam', avatarUrl: null }, role: 'coWriter', status: 'active', invitedAt: at, joinedAt: at },
      ],
    },
  },
});

const axeViolations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include(selector).analyze())
    .violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }));

const WORDS = {
  en: {
    more: 'More actions', alsoIn: 'Also in…', title: 'Also show this entry in', save: 'Save', home: /Written in ✈️ Travel, its home/,
    warning: 'Everyone in 👪 Family will see this entry. Only you can change it.', label: 'Also in', composer: "What's on your mind?",
    oneMore: 'Also in 1 diary', select: 'Select', add: 'Add to this diary', added: '1 entry added to 👪 Family.', close: 'Close',
    linked: 'maya shows this entry here. Only they can change it.', edit: 'Edit', deleteDiary: 'Delete Diary', delete: 'Delete',
    asks: '1 of your entries in “Travel” is also in other diaries.', keep: 'Remove it from “Travel” only: 1 entry stays in its other diaries',
    everywhere: 'Delete it everywhere: 1 entry goes to the recycle bin', onlyHere: '2 of your entries are only in “Travel”.',
    move: 'Move them to your default diary: 2 entries are kept', bin: 'Delete them: 2 entries go to the recycle bin',
    download: 'Download', preview: 'Preview Summary', importEntries: 'Import Entries',
    imported: 'Successfully imported 2 entries (0 duplicates skipped). 1 link to another diary restored. 1 link to another diary was left out: '
      + 'the entry’s own diary, a locked diary, your memoir’s, one you cannot write in, or past 10. New diary: Family.',
  },
  fr: {
    more: "Plus d'actions", alsoIn: 'Aussi dans…', title: 'Montrer aussi cette entrée dans', save: 'Enregistrer', home: /Écrite dans ✈️ Travel, son journal d’origine/,
    warning: 'Tous les membres de 👪 Family verront cette entrée. Personne d’autre que vous ne pourra la modifier.', label: 'Aussi dans',
    composer: "Qu'avez-vous à l'esprit ?", oneMore: 'Aussi dans 1 journal', select: 'Sélectionner', add: 'Ajouter à ce journal',
    added: '1 entrée ajoutée à 👪 Family.', close: 'Fermer', linked: 'maya montre cette entrée ici. Seul l’auteur peut la modifier.',
    edit: 'Modifier', deleteDiary: 'Supprimer le journal', delete: 'Supprimer',
    asks: '1 de vos entrées de « Travel » est aussi dans d’autres journaux.', keep: 'La retirer de « Travel » seulement : 1 entrée reste dans ses autres journaux',
    everywhere: 'La supprimer partout : 1 entrée va dans la corbeille', onlyHere: '2 de vos entrées ne sont que dans « Travel ».',
    move: 'Les déplacer vers votre journal par défaut : 2 entrées sont conservées', bin: 'Les supprimer : 2 entrées vont dans la corbeille',
    download: 'Télécharger', preview: 'Aperçu', importEntries: 'Importer les entrées',
    imported: '2 entrées importées avec succès (0 doublon ignoré). 1 lien vers un autre journal rétabli. 1 lien vers un autre journal a été ignoré : '
      + 'le journal de l’entrée, un journal verrouillé, celui de vos mémoires, un journal où vous ne pouvez pas écrire, ou au-delà de 10. Nouveau journal : Family.',
  },
} as const;

test.describe('An entry in several diaries', () => {
  for (const language of ['en', 'fr'] as const) {
    const words = WORDS[language];

    test(`shows an entry in another diary from its menu, saying first who will see it in a shared one (${language})`, async ({ page }) => {
      await setupMockApp(page, options(language));
      await page.goto('/journal?diary=2');
      await page.locator('#entry-21').getByLabel(words.more).click();
      await page.getByRole('menuitem', { name: words.alsoIn }).click();

      const dialog = page.getByRole('dialog', { name: words.title });
      await expect(dialog.getByText(words.home)).toBeVisible();
      await expect(dialog.getByRole('checkbox', { name: /Vault/ })).toBeDisabled();
      await dialog.getByRole('checkbox', { name: /Family/ }).check();
      await expect(dialog.getByRole('status')).toHaveText(words.warning);
      expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
      await dialog.getByRole('checkbox', { name: /Work/ }).check();
      await dialog.getByRole('button', { name: words.save }).click();
      await expect(dialog).toHaveCount(0);
      await expect(page.locator('#entry-21').getByTestId('entry-also-in')).toContainText(words.label);

      // It shows in Work and in Family, and once in All Diaries
      await page.goto('/journal?diary=1');
      await expect(page.locator('#entry-21')).toBeVisible();
      await page.goto('/journal?diary=3');
      await expect(page.locator('#entry-21')).toBeVisible();
      await page.goto('/journal?diary=all');
      await expect(page.locator('#entry-21')).toHaveCount(1);
    });

    test(`writes a new entry in two diaries from the composer, and adds entries in bulk (${language})`, async ({ page }) => {
      const { state } = await setupMockApp(page, options(language));
      await page.goto('/journal?diary=2');
      await page.getByPlaceholder(words.composer).fill('Packing for the coast');
      const tags = page.locator('form').first().locator('input[placeholder="tags..."]');
      await tags.fill('trip');
      await tags.press('Enter');
      await page.getByRole('button', { name: words.alsoIn, exact: true }).click();
      await page.getByRole('dialog', { name: words.title }).getByRole('checkbox', { name: /Work/ }).check();
      await page.getByRole('dialog', { name: words.title }).getByRole('button', { name: words.save }).click();
      await expect(page.getByRole('button', { name: words.oneMore })).toBeVisible();
      await page.getByRole('button', { name: words.save, exact: true }).click();
      await expect.poll(() => state.entries.find((saved) => saved.content === 'Packing for the coast')?.alsoIn).toEqual([1]);
      await expect(page.getByRole('button', { name: words.alsoIn, exact: true })).toBeVisible();

      await page.getByRole('button', { name: words.select, exact: true }).click();
      await page.locator('#entry-21 input[type="checkbox"]').check();
      // The bulk bar's, after the composer's
      await page.getByRole('button', { name: words.alsoIn, exact: true }).last().click();
      const bulk = page.getByRole('dialog');
      await bulk.getByRole('radio', { name: /Family/ }).check();
      await expect(bulk.getByText(words.warning)).toBeVisible();
      await bulk.getByRole('button', { name: words.add }).click();
      await expect(bulk.getByText(words.added)).toBeVisible();
      expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
      await bulk.getByRole('button', { name: words.close }).click();
      expect(state.entries.find((saved) => saved.id === 21)?.alsoIn).toEqual([3]);
    });

    const deleting = [entry(21, 2, 'The coast at sunrise', { alsoIn: [3] }), entry(24, 2, 'Only in Travel'), entry(25, 2, 'Also only in Travel')];
    const openDeleteDialog = async (page: Page) => {
      await page.goto('/diaries');
      await page.locator('.diary-card').filter({ hasText: 'Travel' }).getByTitle(words.delete).click();
      return page.getByRole('alertdialog', { name: words.deleteDiary });
    };

    test(`asks what becomes of each kind of entry before deleting a diary, and a quick Delete keeps them all (${language})`, async ({ page }) => {
      const { state } = await setupMockApp(page, options(language, deleting));
      const dialog = await openDeleteDialog(page);

      await expect(dialog.getByRole('group', { name: words.onlyHere })).toBeVisible();
      await expect(dialog.getByRole('group', { name: words.asks })).toBeVisible();
      await expect(dialog.getByRole('radio', { name: words.move })).toBeChecked();
      await expect(dialog.getByRole('radio', { name: words.keep })).toBeChecked();
      expect(await axeViolations(page, '[role="alertdialog"]')).toEqual([]);
      await dialog.getByRole('button', { name: words.delete }).click();
      await expect(dialog).toHaveCount(0);
      await expect.poll(() => state.diaries.some((diary) => diary.id === 2)).toBe(false);
      // Kept in Family, now its home; the entries only in Travel went to the default diary
      expect(state.entries.find((saved) => saved.id === 21)).toMatchObject({ diaryId: 3, alsoIn: [] });
      expect(state.entries.filter((saved) => [24, 25].includes(saved.id)).map((saved) => saved.diaryId)).toEqual([1, 1]);
      expect(state.trash).toEqual([]);
    });

    test(`sends the entries of a deleted diary to the recycle bin when asked (${language})`, async ({ page }) => {
      const { state } = await setupMockApp(page, options(language, deleting));
      const dialog = await openDeleteDialog(page);

      await dialog.getByRole('radio', { name: words.bin }).check();
      await dialog.getByRole('radio', { name: words.everywhere }).check();
      expect(await axeViolations(page, '[role="alertdialog"]')).toEqual([]);
      await dialog.getByRole('button', { name: words.delete }).click();
      await expect(dialog).toHaveCount(0);
      await expect.poll(() => state.trash.map((trashed) => trashed.id).sort()).toEqual([21, 24, 25]);
      // Homed in the default diary, so a restore finds one
      expect(state.trash.map((trashed) => trashed.diaryId)).toEqual([1, 1, 1]);
      expect(state.entries.filter((saved) => [21, 24, 25].includes(saved.id))).toEqual([]);
    });

    test(`shows re-imported entries in their other diaries again, creating a missing one (${language})`, async ({ page }) => {
      const { state } = await setupMockApp(page, options(language, [
        entry(21, 2, 'The coast at sunrise', { alsoIn: [3] }),
        entry(24, 2, 'Packing list', { alsoIn: [1] }),
      ]));
      await page.goto('/import-export?diary=all&section=export&format=json');
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: words.download, exact: true }).click();
      const exported = await readFile(await (await download).path());
      expect(JSON.parse(String(exported)).entries.map((saved: { alsoIn?: string[] }) => saved.alsoIn)).toEqual([['Family'], ['Work']]);

      // Imported where Family is gone: it is created; Packing list, imported into Work, is not linked to its own home
      state.diaries = state.diaries.filter((diary) => diary.id !== 3);
      await page.locator('#file-input').setInputFiles({ name: 'journal.json', mimeType: 'application/json', buffer: exported });
      await expect(page.getByText(words.preview, { exact: true })).toBeVisible();
      await page.getByRole('button', { name: words.importEntries }).click();
      await expect(page.getByText(words.imported)).toBeVisible();
      const family = state.diaries.find((diary) => diary.name === 'Family');
      expect(family).toBeDefined();
      expect(state.entries.filter((saved) => ![21, 24].includes(saved.id)).map((saved) => [saved.content, saved.diaryId, saved.alsoIn ?? []])).toEqual(
        expect.arrayContaining([['The coast at sunrise', 1, [family?.id]], ['Packing list', 1, []]]),
      );
      expect(await axeViolations(page, 'main')).toEqual([]);
    });

    test(`lets a co-writer read another member’s entry shown in a shared diary, never change it or see its home (${language})`, async ({ page }) => {
      await setupMockApp(page, options(language));
      await page.goto('/journal?diary=7');

      const shown = page.locator('#entry-31');
      await expect(shown.getByTestId('entry-linked-note')).toHaveText(words.linked);
      await expect(shown.getByTitle(words.edit)).toHaveCount(0);
      // maya's locked entry, shown there too, never reaches the reader
      await expect(page.locator('#entry-32')).toHaveCount(0);
      expect(await axeViolations(page, '#entry-31')).toEqual([]);
      await shown.getByLabel(words.more).click();
      await expect(page.getByRole('menuitem', { name: words.delete })).toHaveCount(0);
      await expect(page.getByRole('menuitem', { name: words.alsoIn })).toHaveCount(0);

      // A locked diary's entry shows in no other diary
      await page.goto('/journal?diary=1');
      await expect(page.locator('#entry-22')).toBeVisible();
      await expect(page.locator('#entry-23')).toHaveCount(0);
    });
  }
});
