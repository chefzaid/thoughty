import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import type { MockEntry } from '../support/mockApp.shared';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 8 (ADR 0029 › Counters, item links and reflections): a counter of tagged entries and people in the
 * grids, a note written from a grid cell, entries about a log item that link back, back-filling and copying in the
 * check-in, and its reflection from the Life check-in template, in English, French and Spanish, with the privacy blur
 * and axe.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

const WORDS = {
  en: { area: 'Socials', happiness: 'Happiness', friends: 'Friend events', trips: 'Trips' },
  fr: { area: 'Social', happiness: 'Bonheur', friends: 'Sorties entre amis', trips: 'Voyages' },
  es: { area: 'Social', happiness: 'Felicidad', friends: 'Planes con amigos', trips: 'Viajes' },
} as const;
type Language = keyof typeof WORDS;

/** Socials: Happiness (monthly, May and February rated), a counter of `friends` entries and Marie, and a Trips log with Lisbon. */
function life(language: Language): MockLifeOptions {
  const words = WORDS[language];
  const metric = { areaId: 1, subAreaId: null, helpText: null, direction: 'higher' as const, unit: null, labels: [], archived: false };
  return {
    areas: [{ id: 1, name: words.area, icon: '🫂', color: '#E76F51', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [
      { ...metric, id: 6, name: words.happiness, type: 'rating', frequency: 'month', minValue: 1, maxValue: 5, position: 0 },
      {
        ...metric, id: 20, name: words.friends, type: 'counter', frequency: 'month', minValue: 0, maxValue: null, position: 1, checkIn: false,
        counterTags: ['friends'], counterPersonIds: [4], counterGroups: [],
      },
    ],
    values: [
      { metricId: 6, period: '2026-05', value: 4, text: null, notApplicable: false },
      { metricId: 6, period: '2026-02', value: 3, text: null, notApplicable: false },
    ],
    logs: [{ id: 4, areaId: 1, name: words.trips, icon: '🧳', position: 0, archived: false }],
    logItems: [{ id: 120, logId: 4, title: 'Lisbon', status: 'done', occurredOn: '2026-05-10', endedOn: null, createdAt: at, updatedAt: at, values: [] }],
  };
}

const ENTRIES: MockEntry[] = [
  { id: 301, date: '2026-06-03', index: 1, title: 'Dinner', content: 'Dinner at the harbour.', tags: ['friends'], visibility: 'private', diaryId: 1 },
  { id: 302, date: '2026-06-08', index: 1, title: 'Coffee', content: 'Coffee with @marie.', tags: [], visibility: 'private', diaryId: 1 },
  { id: 303, date: '2026-05-20', index: 1, title: 'Budgets', content: 'Budgets again.', tags: ['work'], visibility: 'private', diaryId: 1 },
];

async function openLife(page: Page, language: Language, path: string) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, {
    startAuthenticated: true,
    config: { language, theme: language === 'es' ? 'light' : 'dark', lifeTracking: true },
    life: life(language),
    initialEntries: structuredClone(ENTRIES),
    people: [{ id: 4, name: 'Marie', handles: ['marie'], groups: ['Family'], createdAt: at, updatedAt: at }],
  });
  await page.goto(path);
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking counters, item links and reflections', () => {
  test('counts tagged entries and Marie in the grid, writes a note from a cell and an entry about a trip, in English', async ({ page }) => {
    const app = await openLife(page, 'en', '/life/1');
    const counter = page.getByRole('table', { name: 'Friend events' });
    // June: the dinner tagged friends and the coffee with Marie; May: written in, none matching
    await expect(counter.getByText('Friend events, June 2026: 2, counted from your entries.')).toBeAttached();
    await expect(counter.getByText('Friend events, May 2026: 0, counted from your entries.')).toBeAttached();
    await expect(counter.getByRole('textbox', { name: 'Friend events, June 2026' })).toHaveCount(0);
    await expect(page.getByText('Counts your entries: tagged #friends · mentioning Marie.')).toBeVisible();
    // A month without any entry takes a count by hand
    const april = counter.getByRole('textbox', { name: 'Friend events, April 2026' });
    await april.fill('3');
    await april.press('Tab');
    await expect.poll(() => app.state.life.values.find((value) => value.metricId === 20)).toMatchObject({ period: '2026-04', value: 3 });
    await expectAccessible(page);

    // A note on May's happiness, from its cell: the next stop of Tab after the grid
    const may = page.getByRole('textbox', { name: 'Happiness, May 2026' });
    await may.click();
    await page.keyboard.press('Tab');
    const write = page.getByRole('button', { name: 'Write a note on Happiness, May 2026' });
    await expect(write).toBeFocused();
    await page.keyboard.press('Enter');
    const notes = page.getByRole('region', { name: 'Notes on Happiness, May 2026' });
    await notes.getByRole('textbox', { name: 'Note' }).fill('Lisbon, then a quiet end of the month.');
    await expectAccessible(page);
    await notes.getByRole('button', { name: 'Save the note' }).click();
    await expect(notes.getByRole('link', { name: 'Entry of June 15, 2026' })).toBeVisible();
    await expect(may).toHaveAccessibleDescription(/Has notes\./);
    expect(app.state.life.entryLinks).toEqual([expect.objectContaining({ metricId: 6, period: '2026-05' })]);

    // An entry about the Lisbon trip, which links back from the journal
    await page.getByRole('button', { name: 'Entries about Lisbon: 0' }).click();
    const about = page.getByRole('region', { name: 'Entries about Lisbon' });
    await about.getByRole('button', { name: 'Write about it' }).click();
    await about.getByRole('textbox', { name: 'Note' }).fill('Tram 28 at dawn, pastéis in Belém.');
    await about.getByRole('button', { name: 'Save the note' }).click();
    await expect(page.getByRole('button', { name: 'Entries about Lisbon: 1' })).toBeVisible();
    const story = app.state.entries.find((entry) => entry.content === 'Tram 28 at dawn, pastéis in Belém.');
    expect(story).toMatchObject({ date: '2026-06-15', visibility: 'private' });
    expect(app.state.life.entryLinks).toContainEqual(expect.objectContaining({ entryId: story!.id, logItemId: 120, metricId: null }));
    await page.getByRole('button', { name: 'Blur entry text' }).click();
    await expect(about.getByText('Lisbon')).toHaveCSS('filter', /blur/);
    await expectAccessible(page);

    await page.goto(`/journal?entry=${story!.id}`);
    const back = page.getByRole('link', { name: 'About Trips › Lisbon, in Life tracking’s Socials' });
    await back.click();
    await expect(page).toHaveURL(/\/life\/1$/);
  });

  test('back-fills earlier months, copies last month’s values and writes a reflection, in French', async ({ page }) => {
    const app = await openLife(page, 'fr', '/life/check-in');
    await expect(page.getByRole('heading', { level: 1, name: 'Point' })).toBeVisible();
    // The counter counts itself: never asked
    await expect(page.getByRole('textbox', { name: /Sorties entre amis/ })).toHaveCount(0);
    // Happiness since its first value in February: April and March are still empty
    const earlier = page.getByText('2 périodes antérieures encore vides');
    await earlier.click();
    const april = page.getByRole('textbox', { name: /Bonheur.*avril 2026/ });
    await april.fill('3');
    await april.press('Enter');
    await expect.poll(() => app.state.life.values.find((value) => value.period === '2026-04')?.value).toBe(3);
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Copier les valeurs de la période précédente dans les champs vides de Ce mois-ci, juin 2026' }).click();
    await expect(page.getByText('1 valeur copiée de la dernière fois : modifiez-la si besoin.')).toBeAttached();
    await expect(page.getByRole('textbox', { name: /Bonheur.*juin 2026/ })).toHaveValue('4');
    expect(app.state.life.values.find((value) => value.period === '2026-06')).toMatchObject({ metricId: 6, value: 4 });

    const reflection = page.getByRole('region', { name: 'Réflexion' });
    await reflection.getByRole('button', { name: 'Écrire une réflexion' }).click();
    const text = reflection.getByRole('textbox', { name: 'Réflexion' });
    await expect(text).toHaveValue(/^Notez chaque domaine de 1 à 10/);
    await expect(reflection.getByRole('group', { name: 'Une réflexion, à partir du modèle Bilan de vie' })).toBeVisible();
    await expectAccessible(page);
    await reflection.getByRole('button', { name: 'Enregistrer la réflexion' }).click();
    const kept = reflection.getByRole('link', { name: 'Entrée du 15 juin 2026' });
    await expect(kept).toBeVisible();
    const written = app.state.entries.find((entry) => entry.content.startsWith('Notez chaque domaine'));
    expect(written).toMatchObject({ date: '2026-06-15', visibility: 'private', tags: ['life', 'check-in'], format: 'markdown' });
    expect(app.state.life.reflections).toEqual([{ id: 1, entryId: written!.id, day: '2026-06-15' }]);
    await reflection.getByRole('button', { name: /^Délier la réflexion du 15 juin 2026/ }).click();
    await expect(kept).toBeHidden();
    expect(app.state.life.reflections).toEqual([]);
  });

  test('adds a counter of a group of people from the metric form, in Spanish', async ({ page }) => {
    const app = await openLife(page, 'es', '/life/1');
    await page.getByRole('button', { name: 'Añadir un indicador' }).click();
    const form = page.getByRole('group', { name: 'Añadir un indicador' });
    await form.getByRole('textbox', { name: 'Nombre' }).fill('Familia');
    await form.getByRole('combobox', { name: 'Tipo' }).selectOption({ label: 'Contador de entradas' });
    await expect(form.getByText('Un contador se cuenta solo: el repaso no lo pide.')).toBeVisible();
    await form.getByRole('button', { name: 'Añadir indicador', exact: true }).click();
    await expect(form.getByRole('alert')).toContainText('Elige lo que cuenta el contador');
    // The writer's groups are offered as they type
    await form.getByRole('combobox', { name: 'Grupos de personas' }).fill('Family');
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Añadir indicador', exact: true }).click();
    await expect.poll(() => app.state.life.metrics.find((metric) => metric.name === 'Familia')).toMatchObject({ type: 'counter', counterGroups: ['Family'], checkIn: false });
    // June's coffee mentions Marie, of the family
    await expect(page.getByRole('table', { name: 'Familia' }).getByText('Familia, junio 2026: 1, contado desde tus entradas.')).toBeAttached();
  });
});
