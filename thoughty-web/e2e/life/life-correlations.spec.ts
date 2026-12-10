import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import type { MockEntry } from '../support/mockApp.shared';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 15, first part: what moves together across the metrics and the journal, as the strongest links
 * in words, a matrix of an area's metrics or of the journal's series, and the scatter plot of a pair with its table, in
 * English, French and Spanish, in the dark and the light theme, with axe.
 */
const NOW = new Date('2026-03-10T10:00:00');
const at = '2025-07-01T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const MONTHS = ['2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02'];
const HAPPINESS = [2, 3, 3, 4, 4, 5, 5, 5];
const STRESS = [5, 4, 4, 3, 3, 2, 1, 1];
const MOODS = [2, 3, 3, 4, 4, 5, 4, 5];

const NAMES = {
  en: { health: 'Health', work: 'Work', happiness: 'Happiness', stress: 'Stress' },
  fr: { health: 'Santé', work: 'Travail', happiness: 'Bonheur', stress: 'Stress' },
  es: { health: 'Salud', work: 'Trabajo', happiness: 'Felicidad', stress: 'Estrés' },
} as const;

/** An entry on the 5th of each month with its mood, longer month after month, the first four tagged work. */
const ENTRIES: MockEntry[] = MONTHS.map((month, index) => ({
  id: 700 + index,
  date: `${month}-05`,
  index: 1,
  mood: MOODS[index]!,
  content: Array.from({ length: (index + 1) * 5 }, () => 'word').join(' '),
  tags: index < 4 ? ['work'] : [],
  visibility: 'private',
  diaryId: 1,
}));

/** Happiness in Health and Stress in Work, monthly 1–5 ratings: Stress falls as Happiness rises. */
function life(language: Language): MockLifeOptions {
  const names = NAMES[language];
  const area = (id: number, name: string, icon: string) => ({ id, name, icon, color: null, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  const rating = (id: number, areaId: number, name: string, direction: 'higher' | 'lower') => (
    { id, areaId, subAreaId: null, name, helpText: null, type: 'rating' as const, frequency: 'month' as const, direction, minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 }
  );
  return {
    areas: [area(1, names.health, '🏃'), area(2, names.work, '💼')],
    metrics: [rating(1, 1, names.happiness, 'higher'), rating(2, 2, names.stress, 'lower')],
    values: MONTHS.flatMap((period, index) => [
      { metricId: 1, period, value: HAPPINESS[index]!, text: null, notApplicable: false },
      { metricId: 2, period, value: STRESS[index]!, text: null, notApplicable: false },
    ]),
  };
}

async function open(page: Page, language: Language, theme: 'dark' | 'light') {
  await page.clock.setFixedTime(NOW);
  await setupMockApp(page, {
    startAuthenticated: true,
    config: { language, theme, lifeTracking: true },
    initialEntries: ENTRIES,
    life: life(language),
  });
  await page.goto('/life/correlations');
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking correlations', () => {
  test('tells the strongest links, draws a pair, and compares an area or the journal in a matrix, in English', async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    await setupMockApp(page, { startAuthenticated: true, config: { language: 'en', theme: 'dark', lifeTracking: true }, initialEntries: ENTRIES, life: life('en') });
    await page.goto('/life');
    await page.getByRole('link', { name: 'Correlations' }).click();
    await expect(page).toHaveURL(/\/life\/correlations$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Correlations' })).toBeVisible();

    await expect(page.getByRole('region', { name: 'Insights' })).toContainText('In months when Happiness (🏃 Health) was above 4, Stress (💼 Work) averaged 1.33; in the other months, 3.8.');
    const opposite = page.getByRole('listitem').filter({ hasText: 'When Happiness (🏃 Health) is higher, Stress (💼 Work) tends to be lower.' });
    await expect(opposite).toContainText(/Strongly linked: r = -0\.9\d over 8 months\./);
    await expect(page.getByText('Happiness (🏃 Health) and Mood tend to rise and fall together.')).toBeVisible();
    await opposite.getByRole('button', { name: 'Scatter plot of Stress (💼 Work) against Happiness (🏃 Health)' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Scatter plot' })).toBeFocused();
    const plot = page.getByRole('img', { name: 'Stress (💼 Work) against Happiness (🏃 Health)' });
    await expect(plot).toBeVisible();
    await expect(plot.locator('.life-scatter-dot')).toHaveCount(8);

    const matrix = page.getByRole('table', { name: 'Correlations in 🏃 Health' });
    await expect(matrix.getByRole('columnheader')).toHaveText(['Happiness', 'Mood', 'Days written']);
    await matrix.getByRole('button', { name: /^Happiness and Mood\. Strongly linked: r = \+0\.9\d over 8 months\.$/ }).click();
    await expect(page.getByRole('img', { name: 'Mood against Happiness (🏃 Health)' })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('region', { name: 'Scatter plot' }).getByRole('button', { name: 'Show as table' }).click();
    const table = page.getByRole('table', { name: 'Mood against Happiness (🏃 Health)' });
    await expect(table.getByRole('row')).toHaveCount(9);
    await expect(table.getByRole('row', { name: 'July 2025 2 2' })).toBeVisible();

    await page.getByLabel('Compare', { exact: true }).selectOption({ label: 'Your journal' });
    const journal = page.getByRole('table', { name: 'Correlations in Your journal' });
    await expect(journal.getByRole('columnheader')).toHaveText(['Mood', 'Days written', 'Words written', 'Entries tagged work']);
    await expect(journal.getByRole('button', { name: /^Mood and Entries tagged work\. / })).toBeVisible();

    await expect(page.getByText('Happiness (🏃 Health) is highest in January (5 on average) and lowest in July (2).')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Happiness (🏃 Health) by month of the year' })).toBeVisible();

    await page.getByLabel('Compared with').selectOption({ label: 'The next period' });
    const later = page.getByRole('table', { name: 'Correlations in Your journal, each row with each column the next month' });
    await expect(later.getByRole('button', { name: /^Mood and Mood, the next month\. / })).toBeVisible();
    await page.getByLabel('Compared with').selectOption({ label: 'The same period' });

    await page.getByLabel('Periods').selectOption({ label: 'Years' });
    await expect(page.getByText(/^Nothing moves together clearly yet\./)).toBeVisible();
  });

  test('reads the links and the matrix in French in the light theme, and in Spanish', async ({ page }) => {
    await open(page, 'fr', 'light');
    await expect(page.getByRole('heading', { level: 1, name: 'Corrélations' })).toBeVisible();
    const opposite = page.getByRole('listitem').filter({ hasText: 'Quand Bonheur (🏃 Santé) est plus haut, Stress (💼 Travail) a tendance à être plus bas.' });
    await expect(opposite).toContainText(/Fortement liés : r = .0,9\d sur 8 mois\./);
    await opposite.getByRole('button', { name: 'Nuage de points de Stress (💼 Travail) selon Bonheur (🏃 Santé)' }).click();
    await expect(page.getByRole('img', { name: 'Stress (💼 Travail) selon Bonheur (🏃 Santé)' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Corrélations de 🏃 Santé' }).getByRole('columnheader')).toHaveText(['Bonheur', 'Humeur', 'Jours d’écriture']);
    await expectAccessible(page);

    await open(page, 'es', 'dark');
    await expect(page.getByRole('heading', { level: 1, name: 'Correlaciones' })).toBeVisible();
    await expect(page.getByText('Cuando Felicidad (🏃 Salud) es más alto, Estrés (💼 Trabajo) suele ser más bajo.')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Correlaciones de 🏃 Salud' }).getByRole('columnheader')).toHaveText(['Felicidad', 'Estado de ánimo', 'Días escritos']);
  });
});
