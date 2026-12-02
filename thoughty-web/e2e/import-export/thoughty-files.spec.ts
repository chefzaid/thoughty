import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '../support/test';
import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockEntry } from '../support/mockApp.shared';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const journal: MockEntry[] = [
  {
    id: 501,
    date: '2026-11-20',
    index: 1,
    title: 'Coast, again',
    mood: 4,
    content: 'The pier, "at last"\n\n- [x] Swim\n- [ ] Write it down',
    tags: ['trip', 'sea'],
    visibility: 'private',
    format: 'markdown',
    diaryId: 1,
    alsoIn: [2],
    is_favorite: true,
    attachments: [{ id: 71, original_filename: 'pier.png', stored_filename: 'pier-71.png', mimetype: 'image/png', size: 20 }],
  },
  { id: 502, date: '2026-11-21', index: 1, content: 'A quiet day', tags: [], visibility: 'private', format: 'plain', diaryId: 1, is_archived: true },
];

/** Exports in the format picked, and returns the file the browser saved. */
async function exportAs(page: Page, formatLabel: string, downloadLabel: string) {
  await page.locator('#export-section .format-select').selectOption({ label: formatLabel });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: downloadLabel, exact: true }).click();
  const saved = await download;
  return { name: saved.suggestedFilename(), buffer: await readFile((await saved.path()) as string) };
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).include('#import-section').analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Import Thoughty’s own CSV export and Markdown archive', () => {
  test('exports a diary as CSV and imports the file back, its favourite and archived marks and other diaries included', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, initialEntries: journal });
    await page.goto('/import-export?section=export');

    const csv = await exportAs(page, 'CSV (.csv)', 'Download');
    expect(csv.name).toMatch(/\.csv$/);
    expect(csv.buffer.toString('utf8').split('\r\n')[0]).toContain('also_in');
    state.entries = [];

    const importSection = page.locator('#import-section');
    await expect(importSection.getByText(/Thoughty’s CSV export, and Thoughty’s Markdown archive \(ZIP, up to 50\sMB\)/)).toBeVisible();
    await importSection.locator('#file-input').setInputFiles({ name: csv.name, mimeType: 'text/csv', buffer: csv.buffer });
    await expect(importSection.getByText('Preview Summary')).toBeVisible();
    await expect(importSection.locator('.stat').filter({ hasText: 'entries found' })).toContainText('2');
    await expect(importSection.getByText('files to attach')).toHaveCount(0);
    await expectNoAxeViolations(page);
    await importSection.getByRole('button', { name: 'Import Entries' }).click();

    await expect(page.getByText('Successfully imported 2 entries (0 duplicates skipped). 1 link to another diary restored.')).toBeVisible();
    expect((state.lastImportPayload as { format?: string }).format).toBe('csv');
    // The mock journal keeps the newest first
    expect(state.entries.map(({ title, mood, content, is_favorite, is_archived, alsoIn }) => ({ title, mood, content, is_favorite, is_archived, alsoIn }))).toEqual([
      { title: undefined, mood: undefined, content: 'A quiet day', is_favorite: undefined, is_archived: true, alsoIn: undefined },
      { title: 'Coast, again', mood: 4, content: journal[0]!.content, is_favorite: true, is_archived: undefined, alsoIn: [2] },
    ]);

    // A CSV file from elsewhere is refused with the API's reason
    await importSection.locator('#file-input').setInputFiles({ name: 'bank.csv', mimeType: 'text/csv', buffer: Buffer.from('Date,Amount\n2026-01-01,3\n') });
    await expect(page.getByText(/This CSV file is not a Thoughty export: its first line is not the header Thoughty writes/)).toBeVisible();
  });

  test('exports the Markdown archive and imports it back with its files, in French', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, initialEntries: journal, config: { language: 'fr' } });
    await page.goto('/import-export?diary=2&section=export');

    const archive = await exportAs(page, 'Dossier Markdown avec pièces jointes (.zip)', 'Télécharger');
    expect(archive.name).toMatch(/\.zip$/);
    state.entries = [];

    const importSection = page.locator('#import-section');
    await importSection.locator('#file-input').setInputFiles({ name: archive.name, mimeType: 'application/zip', buffer: archive.buffer });
    await expect(importSection.getByText('Aperçu', { exact: true })).toBeVisible();
    await expect(importSection.locator('.stat').filter({ hasText: 'fichiers à joindre' })).toContainText('1');
    expect(state.lastArchiveRequest).toEqual({ diaryId: 2, skipDuplicates: null, size: archive.buffer.length });
    await expectNoAxeViolations(page);
    await importSection.getByRole('button', { name: 'Importer les entrées' }).click();

    await expect(page.getByText(/2 entrées importées.*1 fichier joint de nouveau\./)).toBeVisible();
    expect(state.lastArchiveRequest?.skipDuplicates).toBe('true');
    expect(state.entries.map(({ title, diaryId, is_favorite, is_archived, attachments }) => ({
      title, diaryId, is_favorite, is_archived, files: attachments?.map((file) => file.original_filename),
    }))).toEqual([
      { title: undefined, diaryId: 2, is_favorite: false, is_archived: true, files: [] },
      { title: 'Coast, again', diaryId: 2, is_favorite: true, is_archived: false, files: ['pier.png'] },
    ]);
  });

  test('refuses an archive over the limit in effect before sending it, and a ZIP file without entries, in French', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr' },
      moderation: { appSettings: { limits: { importArchiveMb: 5 } } },
    });
    await page.goto('/import-export?section=import');
    const importSection = page.locator('#import-section');
    await expect(importSection.getByText(/jusqu’à 5\sMo/)).toBeVisible();

    await importSection.locator('#file-input').setInputFiles({ name: 'big.zip', mimeType: 'application/zip', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
    await expect(page.getByText('Ce fichier ZIP dépasse 5 Mo, le maximum d’un import d’archive. Exportez un journal à la fois.')).toBeVisible();
    expect(state.lastArchiveRequest).toBeNull();

    await importSection.locator('#file-input').setInputFiles({ name: 'notes.zip', mimeType: 'application/zip', buffer: Buffer.from('not a zip') });
    await expect(page.getByText('Ce fichier n’est pas une archive ZIP que Thoughty sait lire : elle est peut-être endommagée, chiffrée ou compressée autrement.')).toBeVisible();
    await expect(importSection.getByText('Aperçu', { exact: true })).toHaveCount(0);
  });
});
