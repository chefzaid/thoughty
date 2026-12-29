import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import type { MockLifeEra } from '../support/mockApp.routes.life-eras';
import type { MockEntry } from '../support/mockApp.shared';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 14: an entry marked as a life event from the journal, the life timeline zoomed from the whole life
 * down to a month with the keyboard, an event's card and the same things as a list, the year's achievements and
 * misfortunes, an era given an area and a state in Profile, its band on the area's chart and a formula measuring the
 * share of each year in that state, in English, French and Spanish, with axe.
 */
const NOW = new Date('2026-12-06T10:00:00');
const at = '2026-01-05T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const NAMES = {
  en: { socials: 'Socials', work: 'Work', love: 'Love life', together: 'Months together', trips: 'Trips', state: 'In a relationship' },
  fr: { socials: 'Relations', work: 'Travail', love: 'Vie amoureuse', together: 'Mois en couple', trips: 'Voyages', state: 'En couple' },
  es: { socials: 'Relaciones', work: 'Trabajo', love: 'Vida amorosa', together: 'Meses en pareja', trips: 'Viajes', state: 'En pareja' },
} as const;

const entry = (id: number, date: string, title: string, content: string): MockEntry => ({ id, date, index: 1, title, content, tags: [], visibility: 'private', diaryId: 1 });
const ENTRIES: MockEntry[] = [
  entry(901, '2021-06-25', 'Wedding', 'The best day, with everyone we love.'),
  entry(902, '2021-03-02', 'Breakup', 'It ended in the rain.'),
  { ...entry(903, '2024-05-14', 'Moved to Lisbon', 'The boxes are in and the light is golden.'), attachments: [{ id: 77, original_filename: 'Lisbon.webp', stored_filename: 'lisbon.webp', mimetype: 'image/webp', size: 2048 }] },
];

/** Socials with a monthly love life rating and a yearly share formula, Work, and a Trips log in Socials. */
function life(language: Language, events: MockLifeOptions['events'] = []): MockLifeOptions {
  const names = NAMES[language];
  const area = (id: number, name: string, icon: string) => ({ id, name, icon, color: null, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  const months = ['2021-01', '2021-02', '2021-03', '2021-04', '2021-05', '2021-06', '2021-07'];
  return {
    areas: [area(1, names.socials, '🫂'), area(2, names.work, '💼')],
    metrics: [
      { id: 1, areaId: 1, subAreaId: null, name: names.love, helpText: null, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 },
      {
        id: 2, areaId: 1, subAreaId: null, name: names.together, helpText: null, type: 'formula', frequency: 'year', direction: 'neutral', minValue: null, maxValue: null, unit: null,
        labels: [], archived: false, position: 1, checkIn: false, formula: `round(share("${names.state}") * 12, 1)`,
      },
    ],
    values: months.map((period, index) => ({ metricId: 1, period, value: [4, 3, 1, 2, 3, 5, 5][index]!, text: null, notApplicable: false })),
    logs: [{ id: 5, areaId: 1, name: names.trips, icon: '✈️', position: 0, archived: false }],
    logFields: [],
    logItems: [{ id: 150, logId: 5, title: 'Porto', status: 'done', occurredOn: '2021-08-01', endedOn: '2021-08-05', createdAt: at, updatedAt: at, values: [] }],
    events,
  };
}

const era = (overrides: Partial<MockLifeEra>): MockLifeEra => ({
  id: 1, name: 'With Sam', startDate: '2021-01-01', endDate: '2021-03-01', color: null, emoji: '💞', note: null, areaId: 1, state: 'In a relationship', rating: null, createdAt: at, updatedAt: at, ...overrides,
});

async function open(page: Page, language: Language, path: string, options: { events?: MockLifeOptions['events']; lifeEras?: MockLifeEra[]; quietMode?: boolean } = {}) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, {
    startAuthenticated: true,
    config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true, quietMode: options.quietMode ?? false },
    initialEntries: ENTRIES,
    lifeEras: options.lifeEras ?? [],
    life: life(language, options.events),
  });
  await page.goto(path);
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

const MARKED: MockLifeOptions['events'] = [
  { id: 1, entryId: 902, areaId: 1, impact: -1 },
  { id: 2, entryId: 903, areaId: null, impact: 2 },
];

test.describe('Life tracking timeline, life events and state spans', () => {
  test('marks an entry as a life event from the journal and finds it on the timeline, in English', async ({ page }) => {
    const { state } = await open(page, 'en', '/journal?diary=all', { events: MARKED });
    const card = page.locator('#entry-901');
    await card.getByRole('button', { name: 'More actions' }).click();
    await card.getByRole('menuitem', { name: 'Mark as a life event' }).click();
    const dialog = page.getByRole('dialog', { name: 'Mark as a life event' });
    await expect(dialog).toContainText('June 25, 2021 · Wedding');
    await expect(dialog.getByLabel('Area')).toBeFocused();
    await dialog.getByLabel('Area').selectOption({ label: '🫂 Socials' });
    await dialog.getByRole('radio', { name: 'Very good' }).check();
    await expect(dialog).toBeVisible();
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).include('[role="dialog"]').analyze()).violations).toEqual([]);
    await dialog.getByRole('button', { name: 'Mark it' }).click();
    await expect(dialog).toHaveCount(0);
    expect(state.life.events).toContainEqual(expect.objectContaining({ entryId: 901, areaId: 1, impact: 2 }));

    const badge = card.getByRole('link', { name: 'Life event, Very good: open the life timeline' });
    await expect(badge).toBeVisible();
    await badge.click();
    await expect(page).toHaveURL(/\/life\/timeline$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Your whole life: 2020–2026' })).toBeVisible();
    const drawing = page.getByRole('group', { name: 'Life timeline' });
    await expect(drawing).toHaveAccessibleDescription('Shown here — life eras: 0; life events: 3; log items: 1. Show as list reads them in order.');
    await expectAccessible(page);

    // From the keyboard: a year under the line zooms in, then a month
    await drawing.getByRole('button', { name: 'Zoom into 2020' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 2, name: 'The decade 2020–2029' })).toBeVisible();
    await drawing.getByRole('button', { name: 'Zoom into 2021' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 2, name: 'The year 2021' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Achievements of 2021' })).toContainText('Wedding');
    await expect(page.getByRole('region', { name: 'Misfortunes of 2021' })).toContainText('Breakup');

    await drawing.getByRole('button', { name: 'March 2, 2021: Breakup (Hard, Socials)' }).focus();
    await page.keyboard.press('Enter');
    const event = page.getByRole('article', { name: 'Breakup' });
    await expect(event).toContainText('It ended in the rain.');
    await expect(event.getByRole('link', { name: 'Open the entry' })).toHaveAttribute('href', /entry=902/);
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Show as list' }).click();
    const table = page.getByRole('table', { name: 'Life eras, life events and log items, in order' });
    await expect(table.getByRole('row')).toHaveCount(4);
    await expect(table.getByRole('rowheader', { name: 'August 1, 2021 to August 5, 2021' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Scores of this period' })).toContainText('June 202110.0 out of 10');
    await expectAccessible(page);
  });

  test('gives a life era an area and a state, shown as a band on the area’s chart and measured by a formula, in French', async ({ page }) => {
    const { state } = await open(page, 'fr', '/profile', { lifeEras: [era({ id: 1, name: 'Avec Sam', state: 'En couple' })] });
    const form = page.getByRole('group', { name: 'Ajouter une période de vie' });
    await form.getByLabel('Nom').fill('Avec Alex');
    await form.getByLabel('Date de début').fill('2021-05-01');
    await form.getByLabel('Domaine du Suivi de vie').selectOption({ label: '🫂 Relations' });
    await form.getByLabel('État').fill('En couple');
    await form.getByRole('button', { name: 'Ajouter la période' }).click();
    await expect.poll(() => state.lifeEras.find((each) => each.name === 'Avec Alex')).toMatchObject({ areaId: 1, state: 'En couple' });
    await expect(page.getByText('Relations · En couple').first()).toBeVisible();

    await page.goto('/life/1');
    // Mois en couple: 1 January to 1 March 2021 with Sam, then from 1 May with Alex (305 days of 365), and every month since
    await expect(page.getByRole('cell', { name: 'Mois en couple, 2021 : 10, calculé.' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Mois en couple, 2026 : 12, calculé.' })).toBeVisible();
    const chart = page.getByRole('img', { name: /Vie amoureuse/ }).first();
    await expect(chart).toHaveAccessibleDescription(/États : En couple · Avec Sam, du 1 janvier 2021 au 1 mars 2021; En couple · Avec Alex, depuis le 1 mai 2021\./);
    await expectAccessible(page);
  });

  test('lists an area’s achievements and misfortunes, and reads the timeline as a list in quiet mode, in Spanish', async ({ page }) => {
    await open(page, 'es', '/life/1', { events: MARKED, lifeEras: [era({ state: 'En pareja' })], quietMode: true });
    const section = page.getByRole('region', { name: 'Acontecimientos vitales' });
    await expect(section.getByRole('region', { name: 'Reveses de 2021' })).toContainText('Breakup');
    await expect(section.getByRole('region', { name: 'Logros de 2021' })).toContainText('No hay ningún acontecimiento vital feliz marcado en 2021.');
    await expectAccessible(page);

    await section.getByRole('link', { name: 'Línea de vida' }).click();
    await expect(page.getByRole('group', { name: 'Línea de vida' })).toHaveAccessibleDescription('Etapas de la vida, acontecimientos vitales y elementos de registro de este periodo. Ver como lista los lee en orden.');
    await page.getByLabel('Ámbito', { exact: true }).selectOption({ label: '💼 Trabajo' });
    await page.getByRole('button', { name: 'Ver como lista' }).click();
    await expect(page.getByText('Todavía no hay nada en este periodo.')).toBeVisible();
    await page.getByLabel('Ámbito', { exact: true }).selectOption({ label: 'Todos los ámbitos' });
    const table = page.getByRole('table', { name: 'Etapas de la vida, acontecimientos vitales y elementos de registro, en orden' });
    await expect(table).toContainText('💞 With Sam · En pareja');
    await table.getByRole('button', { name: 'Moved to Lisbon' }).click();
    const card = page.getByRole('article', { name: 'Moved to Lisbon' });
    await expect(card.getByRole('img', { name: 'Lisbon.webp' })).toHaveAttribute('src', '/api/attachments/file/lisbon.webp');
    await expect(card).toContainText('▲▲ Muy feliz');
    await expectAccessible(page);
  });
});
