import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { goToView } from '../support/navigation';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking slice 12: goals on a metric and a log with their progress and a gentle word on the pace, a habit checked
 * off with its streak, the typical week program beside what happened, a metric's target, habit and planned days in its
 * form, and the goals beside Stats' writing goal, in English, French and Spanish, with axe.
 */
const NOW = new Date('2026-12-06T10:00:00');
const at = '2026-06-01T09:00:00.000Z';
type Language = 'en' | 'fr' | 'es';

const NAMES = {
  en: { life: 'Life', health: 'Health', happiness: 'Happiness', lifting: 'Lifting days', stretched: 'Stretched', books: 'Books' },
  fr: { life: 'Vie', health: 'Santé', happiness: 'Bonheur', lifting: 'Jours de musculation', stretched: 'Étirements', books: 'Livres' },
  es: { life: 'Vida', health: 'Salud', happiness: 'Felicidad', lifting: 'Días de pesas', stretched: 'Estiramientos', books: 'Libros' },
} as const;

/**
 * Life with Happiness (aiming for 4) and a Books log of two books done this year; Health with Lifting days planned on
 * Monday, Wednesday and Friday and a daily Stretched habit checked off the last three days. `goals` adds goals.
 */
function life(language: Language, goals: MockLifeOptions['goals'] = []): MockLifeOptions {
  const names = NAMES[language];
  const area = (id: number, name: string) => ({ id, name, icon: id === 1 ? '🌱' : '🏃', color: null, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
  const base = { subAreaId: null, helpText: null, direction: 'higher' as const, unit: null, labels: [], archived: false, position: 0 };
  const days = ['2026-12-03', '2026-12-04', '2026-12-05'];
  return {
    areas: [area(1, names.life), area(2, names.health)],
    metrics: [
      { ...base, id: 1, areaId: 1, name: names.happiness, type: 'rating', frequency: 'month', minValue: 1, maxValue: 5, target: 4 },
      { ...base, id: 2, areaId: 2, name: names.lifting, type: 'number', frequency: 'month', minValue: 0, maxValue: 31, plannedDays: [1, 3, 5] },
      { ...base, id: 3, areaId: 2, name: names.stretched, type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, habit: true, position: 1 },
    ],
    values: [
      ...['2026-09', '2026-10', '2026-11'].map((period, index) => ({ metricId: 1, period, value: 3 + (index % 2), text: null, notApplicable: false })),
      { metricId: 2, period: '2026-11', value: 11, text: null, notApplicable: false },
      ...days.map((period) => ({ metricId: 3, period, value: 1, text: null, notApplicable: false })),
    ],
    logs: [{ id: 4, areaId: 1, name: names.books, icon: '📚', position: 0, archived: false }],
    logFields: [{ id: 41, logId: 4, name: 'Pages', type: 'number', minValue: 0, maxValue: null, unit: null, labels: [], position: 0 }],
    logItems: [['2026-02-10', 320], ['2026-08-01', 410]].map(([occurredOn, pages], index) => ({
      id: 130 + index, logId: 4, title: `${names.books} ${index + 1}`, status: 'done' as const, occurredOn: occurredOn as string, endedOn: null,
      createdAt: at, updatedAt: at, values: [{ fieldId: 41, value: pages as number, text: null, date: null }],
    })),
    goals,
  };
}

const averageGoal = { id: 1, name: null, metricId: 1, logId: null, logFieldId: null, measure: 'average' as const, comparison: 'at_least' as const, target: 4, span: 'year' as const, startsOn: null, endsOn: null };

async function openLife(page: Page, language: Language, path: string, options: MockLifeOptions, extra: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(NOW);
  const app = await setupMockApp(page, { startAuthenticated: true, config: { language, theme: language === 'fr' ? 'light' : 'dark', lifeTracking: true, ...extra }, life: options });
  await page.goto(path);
  return app;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking goals, habits and the typical week', () => {
  test('follows a goal’s progress, sets one on a log, checks a habit off and compares the program with what happened, in English', async ({ page }) => {
    const app = await openLife(page, 'en', '/life', life('en', [averageGoal]));
    await page.getByRole('link', { name: 'Goals and habits' }).click();
    await expect(page).toHaveURL(/\/life\/goals$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Goals and habits' })).toBeVisible();

    const average = page.getByRole('article', { name: 'Life › Happiness' });
    await expect(average).toContainText('Average: at least 4, this year');
    await expect(average.getByText('Average so far: 3.33')).toBeVisible();
    await expect(average.getByText('Behind the pace for now')).toBeVisible();
    await expect(average.getByText('Below the target so far, with time to come back to it.')).toBeVisible();

    await page.getByRole('button', { name: 'Set a goal' }).click();
    const form = page.getByRole('group', { name: 'Set a goal' });
    await form.getByRole('combobox', { name: 'What it measures' }).selectOption({ label: 'Life › Books' });
    await expect(form.getByRole('combobox', { name: 'Measure', exact: true })).toHaveValue('count');
    await form.getByRole('textbox', { name: 'Target' }).fill('12');
    await form.getByRole('textbox', { name: 'Your words for it (optional)' }).fill('Read more');
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Set a goal' }).click();
    await expect.poll(() => app.state.life.goals.map((goal) => [goal.logId, goal.measure, goal.target])).toEqual([[null, 'average', 4], [4, 'count', 12]]);
    const read = page.getByRole('article', { name: 'Read more' });
    await expect(read.getByRole('progressbar', { name: 'Read more: 2 of 12' })).toBeVisible();
    await expect(read.getByText(/About 11 by now would keep it on track/)).toBeVisible();

    const habits = page.getByRole('region', { name: 'Habits' });
    await expect(habits.getByText('3 days in a row')).toBeVisible();
    await expect(habits.getByText('Today is still open.')).toBeVisible();
    await habits.getByRole('button', { name: 'Stretched: Done today' }).click();
    await expect(habits.getByText('4 days in a row')).toBeVisible();
    await expect(habits.getByRole('button', { name: 'Stretched: Done today' })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => app.state.life.values.some((value) => value.metricId === 3 && value.period === '2026-12-06' && value.value === 1)).toBe(true);

    const program = page.getByRole('region', { name: 'Week program' });
    await expect(program.getByRole('row', { name: 'Monday Lifting days' })).toBeVisible();
    await expect(program.getByRole('row', { name: 'Tuesday Nothing planned' })).toBeVisible();
    await expect(program.getByRole('table', { name: 'Planned and done · Lifting days' }).getByText('11 of 13')).toBeVisible();
    await expectAccessible(page);

    await read.getByRole('button', { name: 'Let Read more go' }).click();
    await page.getByRole('alertdialog', { name: 'Let this goal go?' }).getByRole('button', { name: 'Delete' }).click();
    await expect(read).toHaveCount(0);
  });

  test('gives a metric its target, makes a daily yes or no a habit planned on days of the week, in French', async ({ page }) => {
    const app = await openLife(page, 'fr', '/life/1', life('fr'));
    await page.getByRole('button', { name: 'Modifier Bonheur' }).click();
    const form = page.getByRole('group', { name: 'Modifier Bonheur' });
    await expect(form.getByRole('textbox', { name: 'Cible' })).toHaveValue('4');
    await form.getByRole('textbox', { name: 'Cible' }).fill('cinq');
    await form.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(form.getByRole('alert')).toHaveText('Saisissez la cible sous forme de nombre.');
    await form.getByRole('textbox', { name: 'Cible' }).fill('5');
    await form.getByRole('button', { name: 'Enregistrer' }).click();
    await expect.poll(() => app.state.life.metrics.find((metric) => metric.id === 1)?.target).toBe(5);
    await expect(page.getByText('Cible : au moins 5')).toBeVisible();

    await page.goto('/life/2');
    await page.getByRole('button', { name: 'Modifier Étirements' }).click();
    const habit = page.getByRole('group', { name: 'Modifier Étirements' });
    await expect(habit.getByRole('checkbox', { name: /Une habitude/ })).toBeChecked();
    const days = habit.getByRole('group', { name: 'Prévu dans votre semaine type le' });
    await days.getByRole('checkbox', { name: 'samedi' }).check();
    await days.getByRole('checkbox', { name: 'dimanche' }).check();
    await expectAccessible(page);
    await habit.getByRole('button', { name: 'Enregistrer' }).click();
    await expect.poll(() => app.state.life.metrics.find((metric) => metric.id === 3)?.plannedDays).toEqual([6, 7]);
    await expect(page.getByText('Habitude · Prévu le sam., dim.')).toBeVisible();

    await page.goto('/life/goals');
    const program = page.getByRole('region', { name: 'Programme de la semaine' });
    await expect(program.getByRole('row', { name: 'samedi Étirements' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Habitudes' }).getByText('3 jours d’affilée')).toBeVisible();
    await expectAccessible(page);
  });

  test('shows the goals beside the writing goal in Stats and opens the goals page from there, in Spanish', async ({ page }) => {
    await openLife(page, 'es', '/journal', life('es', [averageGoal, { ...averageGoal, id: 2, metricId: 2, measure: 'total', target: 150 }]));
    await goToView(page, 'Estadísticas', 'es');
    const panel = page.getByRole('region', { name: 'Objetivos de vida' });
    await expect(panel.getByText('Vida › Felicidad')).toBeVisible();
    await expect(panel.getByText('Media: al menos 4, este año')).toBeVisible();
    await expect(panel.getByRole('progressbar', { name: 'Salud › Días de pesas: 11 de 150' })).toBeVisible();
    await expect(panel.getByText('Por detrás del ritmo por ahora').first()).toBeVisible();
    await expectAccessible(page);
    await panel.getByRole('link', { name: 'Abrir objetivos y hábitos' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Objetivos y hábitos' })).toBeVisible();
    await expect(page.getByRole('article', { name: 'Salud › Días de pesas' }).getByText('11 de 150')).toBeVisible();
  });

  test('keeps the goals’ words and the check-offs in quiet mode, without their numbers or streaks', async ({ page }) => {
    await openLife(page, 'es', '/life/goals', life('es', [averageGoal]), { quietMode: true });
    const average = page.getByRole('article', { name: 'Vida › Felicidad' });
    await expect(average.getByText('Por detrás del ritmo por ahora')).toBeVisible();
    await expect(average.getByText(/Media hasta ahora/)).toHaveCount(0);
    await expect(average.getByRole('progressbar')).toHaveCount(0);
    await expect(page.getByText(/días seguidos/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Estiramientos: Hecho hoy' })).toBeVisible();
    await expectAccessible(page);
  });
});
