import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeMetric, MockLifeOptions } from '../support/mockApp.routes.life';
import type { components } from '../../src/generated/openapi';
import { expect, test, type Page } from '../support/test';

/**
 * Life tracking's scale presets, start and end dates, and metric succession (ADR 0029, slice 4): a shared scale edited
 * in one place, an area and a metric tracked between dates or during a life era with the periods outside greyed, and a
 * metric redefined as a successor that shows its predecessor's values, in English, French and Spanish.
 */
type MockLifeEra = components['schemas']['LifeEraResponseDto'];

const NOW = new Date('2026-06-15T10:00:00');
const at = '2026-06-01T09:00:00.000Z';

const metric = (fields: Partial<MockLifeMetric> & Pick<MockLifeMetric, 'id' | 'name' | 'type' | 'frequency'>): MockLifeMetric => ({
  areaId: 1, subAreaId: null, helpText: null, direction: 'higher', minValue: 1, maxValue: 5, unit: null, labels: [], position: fields.id, archived: false,
  ...fields,
});

const area = (name: string) => ({ id: 1, name, icon: '🌱', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at });

async function openLife(page: Page, language: 'en' | 'fr' | 'es', life: MockLifeOptions, lifeEras: MockLifeEra[] = []) {
  await page.clock.setFixedTime(NOW);
  return setupMockApp(page, { startAuthenticated: true, config: { language, theme: 'dark', lifeTracking: true }, life, lifeEras });
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Life tracking scale presets, dates and succession', () => {
  test('shares a scale’s words between ratings and edits them in one place, in English', async ({ page }) => {
    const { state } = await openLife(page, 'en', {
      areas: [area('Life')],
      metrics: [metric({ id: 1, name: 'Happiness', type: 'rating', frequency: 'month' })],
    });
    await page.goto('/life');

    const scales = page.getByRole('region', { name: 'Scales' });
    await expect(scales.getByText('No scales yet. Add one to share its words between ratings.')).toBeVisible();
    await scales.getByRole('button', { name: 'Add a scale' }).click();
    const form = page.getByRole('group', { name: 'Add a scale' });
    await form.getByRole('textbox', { name: 'Name' }).fill('Quality');
    await form.getByLabel('Label for 5').fill('Excellent');
    await form.getByLabel('Label for 1').fill('Abysmal');
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Add scale' }).click();
    await expect(scales.getByText('1 to 5 · 1 Abysmal · 5 Excellent')).toBeVisible();

    // A rating follows it: its scale and words come from the preset
    await page.goto('/life/1');
    await page.getByRole('button', { name: 'Edit Happiness' }).click();
    const edit = page.getByRole('group', { name: 'Edit Happiness' });
    await edit.getByLabel('Scale').selectOption({ label: 'Quality (1 to 5)' });
    await expect(edit.getByLabel('Highest score')).toHaveCount(0);
    await expect(edit.getByText(/Its scale and words come from Quality/)).toContainText('1 Abysmal · 5 Excellent');
    await expectAccessible(page);
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('1 Abysmal · 5 Excellent').first()).toBeVisible();
    expect(state.life.metrics[0]).toMatchObject({ scaleId: 1, labels: [{ value: 1, label: 'Abysmal' }, { value: 5, label: 'Excellent' }] });

    // Changing the preset's words changes the rating's
    await page.goto('/life');
    await expect(scales.getByText('Followed by 1 metric')).toBeVisible();
    await scales.getByRole('button', { name: 'Edit Quality' }).click();
    await page.getByRole('group', { name: 'Edit Quality' }).getByLabel('Label for 5').fill('Superb');
    await page.getByRole('group', { name: 'Edit Quality' }).getByRole('button', { name: 'Save' }).click();
    await expect(scales.getByText('1 to 5 · 1 Abysmal · 5 Superb')).toBeVisible();
    expect(state.life.metrics[0]?.labels).toContainEqual({ value: 5, label: 'Superb' });

    // Deleting it leaves the rating its words
    await scales.getByRole('button', { name: 'Delete Quality' }).click();
    await expect(page.getByText('The ratings that follow it keep its scale and words as their own.')).toBeVisible();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(scales.getByText('No scales yet. Add one to share its words between ratings.')).toBeVisible();
    expect(state.life.metrics[0]).toMatchObject({ scaleId: null, labels: [{ value: 1, label: 'Abysmal' }, { value: 5, label: 'Superb' }] });
  });

  test('tracks an area during a life era and a metric between dates, greying the periods outside, in French', async ({ page }) => {
    const era: MockLifeEra = { id: 4, name: 'Société X', startDate: '2025-03-01', endDate: null, color: null, emoji: '💼', note: null, areaId: null, state: null, rating: null, createdAt: at, updatedAt: at };
    const { state } = await openLife(page, 'fr', {
      areas: [area('Travail')],
      metrics: [metric({ id: 1, name: 'Stress', type: 'rating', frequency: 'month' })],
      values: [{ metricId: 1, period: '2025-01', value: 3, text: null, notApplicable: false }],
    }, [era]);
    await page.goto('/life');

    await page.getByRole('button', { name: 'Modifier Travail' }).click();
    const areaForm = page.getByRole('group', { name: 'Modifier Travail' });
    await areaForm.getByRole('radio', { name: 'Pendant une période de vie' }).check();
    await areaForm.getByRole('combobox', { name: 'Période de vie', exact: true }).selectOption({ label: '💼 Société X' });
    await expectAccessible(page);
    await areaForm.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page.getByText('Suivi depuis le 1 mars 2025')).toBeVisible();
    expect(state.life.areas[0]).toMatchObject({ startsOn: '2025-03-01', endsOn: null, eraId: 4 });

    await page.goto('/life/1');
    await expect(page.getByText('Suivi depuis le 1 mars 2025, pendant Société X')).toBeVisible();
    await page.getByRole('button', { name: 'Modifier Stress' }).click();
    const metricForm = page.getByRole('group', { name: 'Modifier Stress' });
    await metricForm.getByRole('radio', { name: 'Entre deux dates' }).check();
    await metricForm.getByLabel('Au', { exact: true }).fill('2025-02-01');
    await metricForm.getByLabel('Du', { exact: true }).fill('2026-04-01');
    await metricForm.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(metricForm.getByRole('alert')).toHaveText('La fin ne peut pas précéder le début.');
    await metricForm.getByLabel('Au', { exact: true }).fill('2026-12-31');
    await metricForm.getByRole('button', { name: 'Enregistrer' }).click();

    // The grid shows the years the dates touch; before the start, cells are greyed and not typed in
    const grid = page.getByRole('table', { name: 'Stress', exact: true });
    await expect(grid.getByRole('rowheader')).toHaveText(['2026']);
    await expect(grid.locator('td.life-grid-outside')).toHaveCount(3);
    await expect(grid.locator('td.life-grid-outside').first()).toContainText('Stress, janvier 2026 : pas suivi à ce moment');
    await expect(page.getByRole('textbox', { name: 'Stress, avril 2026', exact: true })).toBeVisible();
    await expect(page.getByText('Suivi du 1 avril 2026 au 31 décembre 2026').first()).toBeVisible();
    await expectAccessible(page);
  });

  test('redefines a metric as a successor that shows the earlier values greyed, in Spanish', async ({ page }) => {
    const { state } = await openLife(page, 'es', {
      areas: [area('Vida')],
      metrics: [metric({ id: 1, name: 'Felicidad', type: 'rating', frequency: 'month', maxValue: 10 })],
      values: [
        { metricId: 1, period: '2026-02', value: 8, text: null, notApplicable: false },
        { metricId: 1, period: '2026-03', value: 6, text: null, notApplicable: false },
      ],
    });
    await page.goto('/life/1');

    await page.getByRole('button', { name: 'Redefinir Felicidad' }).click();
    const form = page.getByRole('group', { name: 'Redefinir Felicidad' });
    await expect(form.getByText(/Felicidad se archiva con sus valores/)).toBeVisible();
    await expect(form.getByLabel('Tipo')).toBeEnabled();
    await form.getByLabel('Puntuación más alta').fill('5');
    await form.getByLabel('Nueva definición desde el').fill('2026-04-01');
    await expectAccessible(page);
    await form.getByRole('button', { name: 'Redefinir', exact: true }).click();
    await expect(page.getByText('Felicidad redefinido. Los valores anteriores se quedan con el indicador archivado.')).toBeAttached();

    expect(state.life.metrics).toEqual([
      expect.objectContaining({ id: 1, archived: true, endsOn: '2026-03-31', maxValue: 10 }),
      expect.objectContaining({ id: 2, name: 'Felicidad', maxValue: 5, startsOn: '2026-04-01', replacesMetricId: 1 }),
    ]);
    await expect(page.getByText('Redefinido como Felicidad desde el 1 de abril de 2026')).toBeVisible();
    await expect(page.getByText('Continúa Felicidad (Puntuación 1–10 · Mensual), seguido hasta el 31 de marzo de 2026')).toBeVisible();

    // The successor's grid shows the earlier values in their own scale, greyed, and takes its own from April
    const grid = page.getByRole('table', { name: 'Felicidad', exact: true });
    await expect(grid.locator('td.life-grid-earlier')).toHaveCount(2);
    await expect(grid.locator('td.life-grid-earlier').first()).toContainText('8, registrado como Felicidad (Puntuación 1–10 · Mensual)');
    await expect(page.getByText('Valores en gris: Felicidad (Puntuación 1–10 · Mensual), antes del 1 de abril de 2026')).toBeVisible();
    await page.getByRole('textbox', { name: 'Felicidad, abril 2026', exact: true }).fill('4');
    await page.keyboard.press('Enter');
    await expect.poll(() => state.life.values.find((value) => value.metricId === 2)).toMatchObject({ period: '2026-04', value: 4 });
    await expectAccessible(page);
  });
});
