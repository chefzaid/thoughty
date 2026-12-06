import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import type { MockEntry } from '../support/mockApp.shared';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking's links to the journal and its check-in (ADR 0029, slice 7): the check-in screen filled from the
 * keyboard, notes on values written as entries that link back, an area's diary and tags with their entries, and the
 * check-in reminder, in English, French and Spanish, with the privacy blur, quiet mode and axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

const WORDS = {
  en: { area: 'Health', happiness: 'Happiness', sleep: 'Sleep' },
  fr: { area: 'Santé', happiness: 'Bonheur', sleep: 'Sommeil' },
  es: { area: 'Salud', happiness: 'Felicidad', sleep: 'Sueño' },
} as const;
type Language = keyof typeof WORDS;

/** A Health area with Happiness (monthly, 1 to 5) and Sleep (daily hours since January), and May's happiness. */
function life(language: Language, area: { diaryId?: number | null; tags?: string[] } = {}): MockLifeOptions {
  const words = WORDS[language];
  const metric = { areaId: 1, subAreaId: null, helpText: null, direction: 'higher' as const, unit: null, labels: [], archived: false };
  return {
    areas: [{ id: 1, name: words.area, icon: '🏃', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at, ...area }],
    metrics: [
      { ...metric, id: 6, name: words.happiness, type: 'rating', frequency: 'month', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }], position: 0 },
      { ...metric, id: 7, name: words.sleep, type: 'duration', frequency: 'day', minValue: null, maxValue: null, unit: 'hours', position: 1, startsOn: '2026-01-01' },
    ],
    values: [{ metricId: 6, period: '2026-05', value: 4, text: null, notApplicable: false }],
  };
}

const ENTRIES: MockEntry[] = [
  { id: 301, date: '2026-06-10', index: 1, title: 'Long run', content: 'Ran to the lighthouse and back.', tags: ['sport'], visibility: 'private', diaryId: 2 },
  { id: 302, date: '2026-06-12', index: 1, title: 'Board meeting', content: 'Budgets again.', tags: ['work'], visibility: 'private', diaryId: 1 },
];

async function openLife(page: Page, language: Language, path: string, options: { config?: Record<string, unknown>; area?: { diaryId?: number | null; tags?: string[] } } = {}) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, {
    startAuthenticated: true,
    config: { language, theme: 'dark', lifeTracking: true, ...options.config },
    life: life(language, options.area),
    initialEntries: structuredClone(ENTRIES),
  });
  await page.goto(path);
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking links and check-ins', () => {
  test('fills the check-in from the keyboard, writes a note that links back, and turns the reminder on, in English', async ({ page }) => {
    const app = await openLife(page, 'en', '/life');
    await page.getByRole('link', { name: 'Check-in' }).click();
    await expect(page).toHaveURL(/\/life\/check-in$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Check-in' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Still empty from last time', 'Today, June 15, 2026', 'This month, June 2026', 'Reflection', 'Reminder']);
    await expectAccessible(page);

    // Yesterday's sleep, today's, then this month's happiness, from the keyboard
    const yesterday = page.getByRole('region', { name: 'Still empty from last time' }).getByRole('textbox');
    await yesterday.fill('7:30');
    await yesterday.press('Enter');
    const today = page.getByRole('textbox', { name: /Sleep \(hours\).*, June 15, 2026/ });
    await expect(today).toBeFocused();
    await today.fill('lots');
    await today.press('Enter');
    await expect(page.getByRole('alert')).toHaveText('Type a number, n/a when it does not apply, or leave it empty for no data.');
    await today.fill('8');
    await today.press('Enter');
    const month = page.getByRole('textbox', { name: /Happiness.*, June 2026/ });
    await expect(month).toBeFocused();
    await month.fill('5');
    await month.press('Tab');
    await expect(page.getByRole('note')).toHaveText('Everything due is filled in.');
    expect(app.state.life.values.filter((value) => value.period >= '2026-06').map((value) => [value.metricId, value.period, value.value]).sort()).toEqual([
      [6, '2026-06', 5], [7, '2026-06-14', 7.5], [7, '2026-06-15', 8],
    ]);

    // A note on June's happiness: a private entry for today, linked to the value
    await page.getByRole('button', { name: 'Add a note on Happiness, June 2026' }).click();
    const form = page.getByRole('group', { name: 'A note on Happiness, June 2026' });
    await form.getByRole('textbox', { name: 'Note' }).fill('A light month: long runs and early nights.');
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Save the note' }).click();
    await expect(form).toBeHidden();
    const written = app.state.entries.find((entry) => entry.content === 'A light month: long runs and early nights.');
    expect(written).toMatchObject({ date: '2026-06-15', visibility: 'private' });
    expect(app.state.life.entryLinks).toEqual([{ id: 1, entryId: written!.id, metricId: 6, period: '2026-06', logItemId: null }]);
    await expect(page.getByRole('link', { name: 'Entry of June 15, 2026' })).toHaveAttribute('href', `/journal?entry=${written!.id}`);

    // The reminder, by email at 20:00
    const reminder = page.getByRole('region', { name: 'Reminder' });
    await expect(reminder.getByRole('checkbox', { name: 'On my devices with reminders on' })).toBeDisabled();
    // Saved at once, the box shows what the API kept
    await reminder.getByRole('checkbox', { name: 'By email' }).click();
    await expect(reminder.getByRole('checkbox', { name: 'By email' })).toBeChecked();
    await reminder.getByRole('combobox', { name: 'Delivery time' }).selectOption({ label: '8:00 PM' });
    await expect(reminder.getByText(/^Next look:/)).toBeVisible();
    expect(app.state.life.checkInReminder).toMatchObject({ enabled: true, push: false, deliveryHour: 20 });
    await expectAccessible(page);

    // The entry links back to the value from the journal
    await page.goto(`/journal?entry=${written!.id}`);
    const back = page.getByRole('link', { name: 'A note on Happiness · June 2026, in Life tracking’s Health' });
    await expect(back).toBeVisible();
    await back.click();
    await expect(page).toHaveURL(/\/life\/1$/);
    await expect(page.getByRole('region', { name: 'Notes' }).getByText('Happiness · June 2026')).toBeVisible();
  });

  test('links an area to a diary and tags in French, shows their entries blurred, and writes a note there in quiet mode', async ({ page }) => {
    const app = await openLife(page, 'fr', '/life/1', { config: { quietMode: true } });
    const entries = page.getByRole('region', { name: 'Entrées' });
    await expect(entries.getByText(/Liez ce domaine à un journal/)).toBeVisible();
    await entries.getByRole('button', { name: 'Choisir le journal et les étiquettes' }).click();
    await entries.getByRole('combobox', { name: 'Journal' }).selectOption({ label: '💼 Work' });
    await entries.getByRole('textbox', { name: 'Étiquettes' }).fill('sport, #sport');
    await expectAccessible(page);
    await entries.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(entries.getByText('Vos entrées de 💼 Work, #sport.')).toBeVisible();
    expect(app.state.life.areas[0]).toMatchObject({ diaryId: 1, tags: ['sport'] });
    await expect(entries.getByRole('link')).toHaveText(['Board meeting', 'Long run']);
    await page.getByRole('button', { name: 'Flouter le texte des entrées' }).click();
    await expect(entries.getByText('Long run')).toHaveCSS('filter', /blur/);

    const notes = page.getByRole('region', { name: 'Notes' });
    await notes.getByRole('button', { name: 'Écrire une note' }).click();
    await notes.getByRole('combobox', { name: 'Indicateur' }).selectOption({ label: 'Sommeil' });
    await notes.getByRole('combobox', { name: 'Période' }).selectOption({ label: '14 juin 2026' });
    await notes.getByRole('textbox', { name: 'Note' }).fill('Voisins bruyants.');
    await expectAccessible(page);
    await notes.getByRole('button', { name: 'Enregistrer la note' }).click();
    await expect(notes.getByText('Sommeil · 14 juin 2026')).toBeVisible();
    expect(app.state.life.entryLinks).toEqual([expect.objectContaining({ metricId: 7, period: '2026-06-14' })]);
    // In the area's diary
    expect(app.state.entries.find((entry) => entry.content === 'Voisins bruyants.')?.diaryId).toBe(1);
    await notes.getByRole('button', { name: /^Délier cette note de Sommeil/ }).click();
    await expect(notes.getByText('Aucune note sur les valeurs de ce domaine pour l’instant.')).toBeVisible();
    expect(app.state.life.entryLinks).toEqual([]);
  });

  test('speaks Spanish: the check-in, a refused value, and a metric left out of it', async ({ page }) => {
    const app = await openLife(page, 'es', '/life/check-in', { config: { theme: 'light' } });
    await expect(page.getByRole('heading', { level: 1, name: 'Repaso' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Este mes, junio de 2026' })).toBeVisible();
    const month = page.getByRole('textbox', { name: /Felicidad.*junio de 2026/ });
    await month.fill('9');
    await month.press('Enter');
    await expect(page.getByRole('alert')).toContainText('1');
    await expectAccessible(page);

    await page.goto('/life/1');
    await page.getByRole('button', { name: 'Editar Sueño' }).click();
    await page.getByRole('checkbox', { name: 'Pedirlo en el repaso' }).uncheck();
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect.poll(() => app.state.life.metrics.find((metric) => metric.id === 7)?.checkIn).toBe(false);
    await page.goto('/life/check-in');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Este mes, junio de 2026', 'Reflexión', 'Recordatorio']);
  });
});
