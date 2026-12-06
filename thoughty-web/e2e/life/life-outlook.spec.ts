import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import type { MockEntry } from '../support/mockApp.shared';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 14b: the year's outlook, hopes out of 10 and intentions written for the life as a whole and each
 * area, saved and taken away, and a past year's hopes beside its scores and its achievements and misfortunes, in
 * English, French and Spanish, with axe.
 */
const NOW = new Date('2026-12-06T10:00:00');
const at = '2025-01-05T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const NAMES = {
  en: { work: 'Work', health: 'Health', mood: 'Satisfaction' },
  fr: { work: 'Travail', health: 'Santé', mood: 'Satisfaction' },
  es: { work: 'Trabajo', health: 'Salud', mood: 'Satisfacción' },
} as const;

const ENTRIES: MockEntry[] = [
  { id: 901, date: '2025-06-25', index: 1, title: 'Promotion', content: 'They said yes.', tags: [], visibility: 'private', diaryId: 1 },
  { id: 902, date: '2025-02-02', index: 1, title: 'Broken wrist', content: 'Ice on the stairs.', tags: [], visibility: 'private', diaryId: 1 },
];

/** Work with a monthly 1–5 rating over 2025, Health without one, last year's outlook and two life events. */
function life(language: Language): MockLifeOptions {
  const names = NAMES[language];
  const area = (id: number, name: string, icon: string) => ({ id, name, icon, color: null, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  return {
    areas: [area(1, names.work, '💼'), area(2, names.health, '🏃')],
    metrics: [{ id: 1, areaId: 1, subAreaId: null, name: names.mood, helpText: null, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5, unit: null, labels: [], archived: false, position: 0 }],
    values: ['2025-03', '2025-06', '2025-09', '2025-12'].map((period) => ({ metricId: 1, period, value: 4, text: null, notApplicable: false })),
    outlooks: [
      { id: 1, year: 2025, areaId: null, hope: 7, intention: 'Fewer late nights', updatedAt: at },
      { id: 2, year: 2025, areaId: 1, hope: 9, intention: null, updatedAt: at },
    ],
    events: [{ id: 1, entryId: 901, areaId: 1, impact: 2 }, { id: 2, entryId: 902, areaId: 2, impact: -1 }],
  };
}

async function open(page: Page, language: Language, path: string) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, {
    startAuthenticated: true,
    config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true },
    initialEntries: ENTRIES,
    life: life(language),
  });
  await page.goto(path);
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking year outlook and intentions', () => {
  test('writes this year’s hopes and intentions, then reads last year’s beside its scores, in English', async ({ page }) => {
    const { state } = await open(page, 'en', '/life');
    await page.getByRole('link', { name: 'Year outlook' }).click();
    await expect(page).toHaveURL(/\/life\/outlook$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Outlook for 2026' })).toBeVisible();
    const form = page.getByRole('form', { name: 'Your hopes and intentions for 2026' });
    const whole = form.getByRole('group', { name: 'Life as a whole' });
    await whole.getByLabel('Hoped score').selectOption({ label: '8 out of 10' });
    await whole.getByLabel('Intentions').fill('Read more, scroll less.');
    await form.getByRole('group', { name: '💼 Work' }).getByLabel('Hoped score').selectOption({ label: '6 out of 10' });
    await form.getByRole('button', { name: 'Save the outlook' }).click();
    await expect(form.getByRole('status')).toHaveText('The outlook for 2026 is saved.');
    expect(state.life.outlooks).toContainEqual(expect.objectContaining({ year: 2026, areaId: null, hope: 8, intention: 'Read more, scroll less.' }));
    expect(state.life.outlooks).toContainEqual(expect.objectContaining({ year: 2026, areaId: 1, hope: 6, intention: null }));
    await expect(page.getByRole('table', { name: 'How 2026 is going so far' }).getByRole('row')).toHaveCount(3);
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Earlier year' }).click();
    await expect(page).toHaveURL(/\/life\/outlook\?year=2025$/);
    const table = page.getByRole('table', { name: 'How 2025 went' });
    await expect(table.getByRole('row', { name: /Work/ })).toContainText('9 out of 10');
    await expect(table.getByRole('row', { name: /Work/ })).toContainText('7.5 out of 10');
    await expect(table.getByRole('row', { name: /Work/ })).toContainText('1.5 below the hope');
    await expect(table.getByRole('row', { name: /Life as a whole/ })).toContainText('Hope met');
    await expect(table.getByRole('row', { name: /Life as a whole/ })).toContainText('Fewer late nights');
    await expect(page.getByRole('region', { name: 'Achievements of 2025' })).toContainText('Promotion');
    await expect(page.getByRole('region', { name: 'Misfortunes of 2025' })).toContainText('Broken wrist');
    await expectAccessible(page);

    // Emptying a row takes its outlook away
    const lastYear = page.getByRole('form', { name: 'Your hopes and intentions for 2025' });
    await lastYear.getByRole('group', { name: '💼 Work' }).getByLabel('Hoped score').selectOption({ label: 'No hope set' });
    await lastYear.getByRole('button', { name: 'Save the outlook' }).click();
    await expect(lastYear.getByRole('status')).toHaveText('The outlook for 2025 is saved.');
    expect(state.life.outlooks.some((outlook) => outlook.year === 2025 && outlook.areaId === 1)).toBe(false);
    await expect(table.getByRole('row')).toHaveCount(2);
  });

  for (const [language, labels] of [
    ['fr', { open: 'Perspectives de l’année', form: 'Vos espoirs et vos intentions pour 2026', hope: 'Score espéré', option: '7 sur 10', save: 'Enregistrer les perspectives', saved: 'Les perspectives pour 2026 sont enregistrées.' }],
    ['es', { open: 'Perspectivas del año', form: 'Tus esperanzas e intenciones para 2026', hope: 'Puntuación esperada', option: '7 de 10', save: 'Guardar las perspectivas', saved: 'Las perspectivas para 2026 están guardadas.' }],
  ] as const) {
    test(`writes a hope for this year, in ${language === 'fr' ? 'French' : 'Spanish'}`, async ({ page }) => {
      const { state } = await open(page, language, '/life');
      await page.getByRole('link', { name: labels.open }).click();
      const form = page.getByRole('form', { name: labels.form });
      await form.getByRole('group', { name: `🏃 ${NAMES[language].health}` }).getByLabel(labels.hope).selectOption({ label: labels.option });
      await form.getByRole('button', { name: labels.save }).click();
      await expect(form.getByRole('status')).toHaveText(labels.saved);
      expect(state.life.outlooks).toContainEqual(expect.objectContaining({ year: 2026, areaId: 2, hope: 7 }));
      await expectAccessible(page);
    });
  }
});
