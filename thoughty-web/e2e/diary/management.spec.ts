import { test, expect, type Page } from '../support/test';
import { setupMockApp } from '../support/mockApp';

test.describe('Diary management', () => {
  test('creates, edits, reorders, defaults, and deletes diaries without stranding entries', async ({ page }) => {
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      initialEntries: [
        {
          id: 301,
          date: '2024-04-18',
          index: 1,
          content: 'Personal diary entry that should move on delete',
          tags: ['personal'],
          visibility: 'private',
          diaryId: 2,
        },
      ],
    });

    await page.goto('/diaries?from=journal&diary=all');
    await page.getByPlaceholder('Diary Name').fill('Dreams');
    await page.getByRole('button', { name: 'Create Diary' }).click();

    await expect(page.getByText('Dreams')).toBeVisible();
    expect(state.diaries.some((diary) => diary.name === 'Dreams')).toBe(true);

    const dreamsCard = page.locator('.diary-card', { hasText: 'Dreams' });
    await dreamsCard.getByTitle('Edit').click();
    await page.locator('.diary-card.editing input.diary-name-input').fill('Dream Log');
    await page.locator('.diary-card.editing .edit-form').getByRole('button', { name: 'Save' }).click();

    await expect(page.locator('.diary-name').getByText('Dream Log', { exact: true })).toBeVisible();
    expect(state.diaries.some((diary) => diary.name === 'Dream Log')).toBe(true);

    await page.getByLabel('Dream Log Drag to reorder').press('ArrowUp');
    await expect.poll(() => state.diaries[1]?.name).toBe('Dream Log');

    const dreamLogCard = page.locator('.diary-card', { hasText: 'Dream Log' });
    await dreamLogCard.getByTitle('Set as Default').click();
    await expect.poll(() => state.diaries.find((diary) => diary.name === 'Dream Log')?.isDefault).toBe(true);

    const personalCard = page.locator('.diary-card', { hasText: 'Personal' });
    await personalCard.getByTitle('Delete').click();
    await expect(page.getByText('“Personal” will be deleted.')).toBeVisible();
    // Its one entry moves to the default diary unless the writer chooses the recycle bin (ADR 0027)
    await expect(page.getByRole('group', { name: '1 of your entries is only in “Personal”.' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Move it to your default diary: 1 entry is kept' })).toBeChecked();
    await page.locator('div.fixed.inset-0.z-50').getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByText('Personal')).toHaveCount(0);
    await expect.poll(() => state.entries.find((entry) => entry.id === 301)?.diaryId).toBe(3);

    await page.locator('.diary-manager .page-back').click();
    await expect(page).toHaveURL(/\/journal\?diary=all$/);
  });

  test('refuses a second diary of the same name with the API message, keeping what was typed', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true });
    const taken = page.locator('.error-message', { hasText: 'A diary with this name already exists.' });

    await page.goto('/diaries?from=journal&diary=all');
    await page.getByPlaceholder('Diary Name').fill('  personal ');
    await page.getByRole('button', { name: 'Create Diary' }).click();

    await expect(taken).toBeVisible();
    await expect(page.getByPlaceholder('Diary Name')).toHaveValue('  personal ');
    expect(state.diaries.map((diary) => diary.name)).toEqual(['Work', 'Personal']);

    await page.locator('.diary-card', { hasText: 'Work' }).getByTitle('Edit').click();
    await page.locator('.diary-card.editing input.diary-name-input').fill('PERSONAL');
    await page.locator('.diary-card.editing .edit-form').getByRole('button', { name: 'Save' }).click();

    await expect(taken).toBeVisible();
    await expect(page.locator('.diary-card.editing input.diary-name-input')).toHaveValue('PERSONAL');
    expect(state.diaries.map((diary) => diary.name)).toEqual(['Work', 'Personal']);
  });

  test('starts a new entry with its diary’s default visibility, chosen in Manage Diaries, the entry’s own choice winning', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true });
    const publicSwitch = (page: Page) => page.locator('form').first().locator('button[title="Public - visible to everyone"]');
    const privateSwitch = (page: Page) => page.locator('form').first().locator('button[title="Private - only you can see"]');

    await page.goto('/diaries?from=journal&diary=1');
    await page.locator('.diary-card', { hasText: 'Personal' }).getByTitle('Edit').click();
    await page.locator('.diary-card.editing').getByRole('button', { name: 'Toggle visibility' }).click();
    await page.locator('.diary-card.editing').getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => state.diaries.find((diary) => diary.id === 2)?.visibility).toBe('public');

    await page.goto('/journal?diary=1');
    await expect(privateSwitch(page)).toBeVisible();
    await page.getByTitle('Personal', { exact: true }).click();
    await expect(publicSwitch(page)).toBeVisible();

    // Kept private this once; the next entry starts public again
    await publicSwitch(page).click();
    await expect(privateSwitch(page)).toBeVisible();
    await page.getByPlaceholder("What's on your mind?").fill('Just for me');
    const tags = page.locator('form').first().locator('input[placeholder="tags..."]');
    await tags.fill('quiet');
    await tags.press('Enter');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect.poll(() => state.entries.find((entry) => entry.content === 'Just for me')).toEqual(
      expect.objectContaining({ diaryId: 2, visibility: 'private' }),
    );
    await expect(publicSwitch(page)).toBeVisible();
  });
});