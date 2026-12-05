import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeMetric, MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking's metric types and frequencies (ADR 0029, slice 3): durations, yes or no, choices, how often, trends
 * and texts, in daily, weekly, quarterly and yearly grids, set up in the metric form and typed by keyboard, in English,
 * French and Spanish.
 */
const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

const metric = (fields: Partial<MockLifeMetric> & Pick<MockLifeMetric, 'id' | 'name' | 'type' | 'frequency'>): MockLifeMetric => ({
  areaId: 1, subAreaId: null, helpText: null, direction: 'higher', minValue: null, maxValue: null, unit: null, labels: [], position: fields.id, archived: false,
  ...fields,
});

const LIFE: MockLifeOptions = {
  areas: [{ id: 1, name: 'Workout', icon: '🏋️', color: '#2B9348', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
  metrics: [
    metric({ id: 1, name: 'Sleep', type: 'duration', frequency: 'day', unit: 'hours', maxValue: 24 }),
    metric({ id: 2, name: 'Gym', type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1 }),
    metric({ id: 3, name: 'Program', type: 'choice', frequency: 'week', direction: 'neutral', labels: [{ value: 1, label: 'Push' }, { value: 2, label: 'Pull' }, { value: 3, label: 'Legs' }] }),
    metric({ id: 4, name: 'Rest', type: 'frequency', frequency: 'quarter', minValue: 0, maxValue: 4 }),
    metric({ id: 5, name: 'Form', type: 'trend', frequency: 'year', minValue: -2, maxValue: 2 }),
    metric({ id: 6, name: 'Notes', type: 'text', frequency: 'year', direction: 'neutral' }),
  ],
  values: [
    { metricId: 1, period: '2026-06-01', value: 7.5, text: null, notApplicable: false },
    { metricId: 3, period: '2026-06-01', value: 2, text: null, notApplicable: false },
    { metricId: 5, period: '2025', value: 1, text: null, notApplicable: false },
  ],
};

async function openLife(page: Page, language: 'en' | 'fr' | 'es' = 'en', life: MockLifeOptions = LIFE) {
  await page.clock.setFixedTime(NOW);
  return setupMockApp(page, { startAuthenticated: true, config: { language, theme: 'dark', lifeTracking: true }, life });
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

const cell = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const valueOf = (state: Awaited<ReturnType<typeof openLife>>['state'], metricId: number, period: string) =>
  state.life.values.find((value) => value.metricId === metricId && value.period === period);

test.describe('Life tracking types and frequencies', () => {
  test('fills a month of daily metrics, a weekly choice, a quarterly frequency and yearly trends and texts by keyboard', async ({ page }) => {
    const { state } = await openLife(page);
    await page.goto('/life/1');

    // The daily metrics, a row per day of the month
    const daily = page.getByRole('table', { name: 'Daily metrics, June 2026' });
    await expect(daily.getByRole('columnheader')).toHaveText(['Day', 'Sleep (hours)', 'Gym']);
    await expect(cell(page, 'Sleep, Monday, June 1, 2026')).toHaveValue('7:30');
    await expectAccessible(page);
    await cell(page, 'Sleep, Tuesday, June 2, 2026').click();
    await page.keyboard.type('6h45');
    await page.keyboard.press('ArrowRight');
    await expect(cell(page, 'Gym, Tuesday, June 2, 2026')).toBeFocused();
    await expect.poll(() => valueOf(state, 1, '2026-06-02')).toMatchObject({ value: 6.75 });
    await page.keyboard.type('y');
    await page.keyboard.press('Enter');
    await expect.poll(() => valueOf(state, 2, '2026-06-02')).toMatchObject({ value: 1 });
    await expect(cell(page, 'Gym, Tuesday, June 2, 2026')).toHaveValue('Yes');
    await expect(cell(page, 'Gym, Wednesday, June 3, 2026')).toBeFocused();
    await page.getByRole('button', { name: 'Previous month' }).click();
    await expect(page.getByRole('table', { name: 'Daily metrics, May 2026' })).toBeVisible();

    // A weekly choice: a year × week grid, by the option's number or word
    const weekly = page.getByRole('table', { name: 'Program', exact: true });
    await expect(weekly.getByRole('columnheader', { name: 'W53' })).toBeVisible();
    await expect(cell(page, 'Program, week 23 of 2026, from June 1, 2026')).toHaveValue('Pull');
    await cell(page, 'Program, week 24 of 2026, from June 8, 2026').click();
    await page.keyboard.type('3');
    await page.keyboard.press('Enter');
    await expect.poll(() => valueOf(state, 3, '2026-06-08')).toMatchObject({ value: 3 });
    await expect(cell(page, 'Program, week 24 of 2026, from June 8, 2026')).toHaveValue('Legs');
    await cell(page, 'Program, week 25 of 2026, from June 15, 2026').click();
    await page.keyboard.type('Run');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Program, week 25 of 2026, from June 15, 2026: Type one of Push, Pull, Legs, the start of it or its number.')).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press('Escape');

    // A quarterly frequency
    await expect(page.getByRole('table', { name: 'Rest', exact: true }).getByRole('columnheader')).toHaveText(['Year', 'Q1', 'Q2', 'Q3', 'Q4']);
    await cell(page, 'Rest, Quarter 2 2026').click();
    await page.keyboard.type('some');
    await page.keyboard.press('Enter');
    await expect.poll(() => valueOf(state, 4, '2026-Q2')).toMatchObject({ value: 2 });

    // Yearly: a trend by its mark, a text by its words
    await expect(cell(page, 'Form, 2025')).toHaveValue('+');
    await expect(cell(page, 'Form, 2025')).toHaveAttribute('title', 'Better');
    await cell(page, 'Form, 2026').click();
    await page.keyboard.type('--');
    await page.keyboard.press('Tab');
    await expect.poll(() => valueOf(state, 5, '2026')).toMatchObject({ value: -2 });
    await cell(page, 'Notes, 2026').click();
    await page.keyboard.type('Back to lifting after the knee');
    await page.keyboard.press('Enter');
    await expect.poll(() => valueOf(state, 6, '2026')).toMatchObject({ value: null, text: 'Back to lifting after the knee' });
    await expectAccessible(page);
  });

  test('adds a choice and a duration in the metric form, then keeps a choice’s keys through a rename', async ({ page }) => {
    const { state } = await openLife(page, 'en', { ...LIFE, metrics: [], values: [] });
    await page.goto('/life/1');

    await page.getByRole('button', { name: 'Add a metric' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Company');
    await page.getByLabel('Type').selectOption('choice');
    await page.getByLabel('Tracked').selectOption('week');
    await expect(page.getByLabel('Better when')).toHaveCount(0);
    await page.getByRole('textbox', { name: 'Option 1' }).fill('Solo');
    await page.getByRole('textbox', { name: 'Option 2' }).fill('Friends');
    await page.getByRole('button', { name: 'Add an option' }).click();
    await page.getByRole('textbox', { name: 'Option 3' }).fill('Family');
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Add metric' }).click();
    await expect.poll(() => state.life.metrics[0]).toMatchObject({ type: 'choice', frequency: 'week', direction: 'neutral', labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Friends' }, { value: 3, label: 'Family' }] });
    const metrics = page.getByRole('region', { name: 'Metrics' });
    await expect(metrics.getByText('Choice: Solo, Friends, Family · Weekly')).toBeVisible();

    await cell(page, 'Company, week 24 of 2026, from June 8, 2026').fill('fri');
    await page.keyboard.press('Enter');
    await expect.poll(() => valueOf(state, 1, '2026-06-08')).toMatchObject({ value: 2 });

    await metrics.getByRole('button', { name: 'Edit Company' }).click();
    await page.getByRole('textbox', { name: 'Option 2' }).fill('Friends and colleagues');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(cell(page, 'Company, week 24 of 2026, from June 8, 2026')).toHaveValue('Friends and colleagues');

    await page.getByRole('button', { name: 'Add a metric' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Time ill');
    await page.getByLabel('Type').selectOption('duration');
    await page.getByLabel('Tracked').selectOption('year');
    await page.getByLabel('Counted in').selectOption('days');
    await page.getByRole('button', { name: 'Add metric' }).click();
    await expect(metrics.getByText('Duration in days · Yearly · Higher is better')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Yearly metrics' }).getByRole('rowheader', { name: 'Time ill (days)' })).toBeVisible();
  });

  for (const [language, words] of [
    ['fr', { daily: 'Indicateurs quotidiens, juin 2026', gym: 'Gym, lundi 1 juin 2026', yes: 'oui', shown: 'Oui', quarter: 'Rest, Trimestre 2 2026', often: 'souv', shownOften: 'Souvent', type: 'Type', choice: 'Choix' }],
    ['es', { daily: 'Indicadores diarios, junio de 2026', gym: 'Gym, lunes, 1 de junio de 2026', yes: 'sí', shown: 'Sí', quarter: 'Rest, Trimestre 2 2026', often: 'a m', shownOften: 'A menudo', type: 'Tipo', choice: 'Opción' }],
  ] as const) {
    test(`speaks ${language === 'fr' ? 'French' : 'Spanish'}: the grids and the words their cells take`, async ({ page }) => {
      const { state } = await openLife(page, language);
      await page.goto('/life/1');

      await expect(page.getByRole('table', { name: words.daily })).toBeVisible();
      await cell(page, words.gym).click();
      await page.keyboard.type(words.yes);
      await page.keyboard.press('Enter');
      await expect.poll(() => valueOf(state, 2, '2026-06-01')).toMatchObject({ value: 1 });
      await expect(cell(page, words.gym)).toHaveValue(words.shown);

      await cell(page, words.quarter).click();
      await page.keyboard.type(words.often);
      await page.keyboard.press('Enter');
      await expect.poll(() => valueOf(state, 4, '2026-Q2')).toMatchObject({ value: 3 });
      await expect(cell(page, words.quarter)).toHaveValue(words.shownOften);
      await expectAccessible(page);

      await page.getByRole('button', { name: /^(Ajouter un indicateur|Añadir un indicador)$/ }).click();
      await expect(page.getByLabel(words.type).getByRole('option', { name: words.choice })).toHaveCount(1);
    });
  }
});
