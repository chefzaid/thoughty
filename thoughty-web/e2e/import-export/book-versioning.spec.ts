import AxeBuilder from '../support/axe';
import { expect, test } from '../support/test';

import { setupMockApp } from '../support/mockApp';

test.describe('Book versioning', () => {
  test('saves and downloads an immutable book version', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      initialEntries: [
        { id: 1, date: '2024-05-01', index: 1, content: 'An idea for the garden', tags: ['ideas'], visibility: 'private', diaryId: 1 },
        { id: 2, date: '2024-05-02', index: 1, content: 'Planning the week', tags: ['work'], visibility: 'private', diaryId: 1 },
        { id: 3, date: '2024-05-03', index: 1, content: 'Another idea', tags: ['ideas'], visibility: 'private', diaryId: 1 },
      ],
    });

    await page.goto('/import-export?diary=1&section=book');

    const bookSection = page.locator('#book-section');
    await expect(bookSection.getByText(/Save a version to preserve this book/)).toBeVisible();
    await bookSection.getByLabel('Title').fill('Summer Notes');
    await bookSection.getByLabel('Format').selectOption('md');
    await bookSection.getByRole('button', { name: 'Save First Version' }).click();

    await expect(page.getByText('Book version 1 saved')).toBeVisible();
    await expect(bookSection.getByText('Version 1')).toBeVisible();
    await expect(bookSection.getByText('2 chapters · 3 entries')).toBeVisible();
    await expect(bookSection.getByText(/3 new entries · 2 new chapters/)).toBeVisible();
    await expect(bookSection.getByRole('button', { name: 'Create New Version' })).toBeVisible();
    await expect(bookSection.getByText('From the journal')).toBeVisible();
    await expect.poll(() => state.lastBookVersionRequestUrl?.searchParams.get('diaryId')).toBe('1');
    await expect.poll(() => state.lastBookVersionRequestUrl?.searchParams.get('format')).toBe('md');

    await bookSection.getByRole('button', { name: 'Download version 1' }).click();
    await expect.poll(() => state.lastBookVersionDownloadId).toBe(101);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(bookSection.getByText('Version History')).toBeVisible();
    expect(await bookSection.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  });

  for (const width of [1024, 600]) {
    test(`keeps every version's buttons in one place at ${width}px, whatever its change line, with the French colon`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const { state } = await setupMockApp(page, {
        startAuthenticated: true,
        config: { language: 'fr' },
        initialEntries: [
          { id: 1, date: '2024-05-01', index: 1, content: 'Une idée pour le jardin', tags: ['idées'], visibility: 'private', diaryId: 1 },
          { id: 2, date: '2024-05-02', index: 1, content: 'Préparer la semaine', tags: ['travail'], visibility: 'private', diaryId: 1 },
          { id: 3, date: '2024-05-03', index: 1, content: 'Une autre idée', tags: ['idées'], visibility: 'private', diaryId: 1 },
        ],
      });
      await page.goto('/import-export?diary=1&section=book');

      const bookSection = page.locator('#book-section');
      await bookSection.getByLabel('Titre').fill('Notes d’été');
      await bookSection.getByRole('button', { name: 'Enregistrer la première version' }).click();
      await expect(bookSection.getByText('3 nouvelles entrées · 2 nouveaux chapitres : idées, travail')).toBeVisible();
      state.entries.push({ id: 4, date: '2024-05-04', index: 1, content: 'La récolte', tags: ['récolte'], visibility: 'private', diaryId: 1 });
      await bookSection.getByRole('button', { name: 'Créer une nouvelle version' }).click();
      await expect(bookSection.getByText('1 nouvelle entrée · 1 nouveau chapitre : récolte')).toBeVisible();

      // The rows' text differs in length; the share and download buttons still line up at each row's end
      const rows = bookSection.locator('.book-version-item');
      await expect(rows).toHaveCount(2);
      const places = await rows.evaluateAll((items) => items.map((item) => {
        const row = item.getBoundingClientRect();
        const [share, download] = Array.from(item.querySelectorAll('.io-icon-btn'), (button) => button.getBoundingClientRect());
        return { rowRight: row.right - Number.parseFloat(getComputedStyle(item).paddingRight), share: share!.left, download: download!.left, downloadRight: download!.right };
      }));
      expect(places[1]!.share).toBe(places[0]!.share);
      expect(places[1]!.download).toBe(places[0]!.download);
      for (const place of places) expect(Math.abs(place.downloadRight - place.rowRight)).toBeLessThanOrEqual(1);
      expect(await bookSection.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .include('.book-version-history')
        .analyze();
      expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
    });
  }
});
