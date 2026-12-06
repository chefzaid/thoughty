import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockEntry } from '../support/mockApp.shared';
import { expect, test } from '../support/test';

/**
 * Life tracking slice 14b: an entry written from the built-in Achievement template, its mark changed in the composer and
 * set once saved, in Spanish with axe; then the latest life events and the year's achievements and misfortunes on a
 * dashboard, in English.
 */
const NOW = new Date('2026-12-06T10:00:00');
const at = '2026-01-05T09:00:00.000Z';

const area = (id: number, name: string, icon: string) => ({ id, name, icon, color: null, description: null, position: id - 1, archived: false, createdAt: at, updatedAt: at });
const ENTRIES: MockEntry[] = [
  { id: 902, date: '2026-03-02', index: 1, title: 'Muñeca rota', content: 'Me caí en bici.', tags: ['salud'], visibility: 'private', diaryId: 1 },
];

test.describe('Life tracking: Achievement and Misfortune templates and life events on dashboards', () => {
  test('marks an entry written from the Achievement template as a life event once saved, in Spanish', async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'es', theme: 'dark', lifeTracking: true },
      initialEntries: ENTRIES,
      life: { areas: [area(1, 'Trabajo', '💼'), area(2, 'Salud', '🩺')], events: [{ id: 1, entryId: 902, areaId: 2, impact: -2 }] },
    });
    await page.goto('/journal');

    const form = page.locator('form').first();
    await form.getByLabel('Plantilla de entrada').selectOption({ label: 'Logro' });
    const mark = form.getByRole('group', { name: 'Acontecimiento vital' });
    await expect(mark).toBeVisible();
    await expect(mark.getByLabel('Cómo pesó')).toHaveValue('1');
    await mark.getByLabel('Cómo pesó').selectOption({ label: 'Muy feliz' });
    await mark.getByLabel('Ámbito').selectOption({ label: '💼 Trabajo' });
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).include('form').analyze();
    expect(results.violations).toEqual([]);
    await page.getByRole('button', { name: 'Guardar', exact: true }).click();

    await expect.poll(() => state.entries.find((entry) => entry.content.startsWith('Lo que he logrado'))?.id).toBeDefined();
    const saved = state.entries.find((entry) => entry.content.startsWith('Lo que he logrado'))!;
    expect(saved.tags).toEqual(['achievement']);
    await expect.poll(() => state.life.events.find((event) => event.entryId === saved.id)).toMatchObject({ areaId: 1, impact: 2 });
    await expect(form.getByRole('group', { name: 'Acontecimiento vital' })).toHaveCount(0);
    await expect(page.locator(`#entry-${saved.id}`).getByRole('link', { name: /^Acontecimiento vital, Muy feliz/ })).toBeVisible();
  });

  test('shows the latest life events and the year’s achievements and misfortunes on a dashboard, in English', async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    const events = [{ id: 1, entryId: 902, areaId: 2, impact: -2 as const }];
    const dashboard = { id: 1, name: 'Overview', position: 0, widgets: [{ id: 1, dashboardId: 1, kind: 'events' as const, metricId: null, logId: null, chart: null, span: null, position: 0 }] };
    await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'en', theme: 'light', lifeTracking: true },
      initialEntries: ENTRIES,
      life: { areas: [area(1, 'Work', '💼'), area(2, 'Health', '🩺')], events, dashboards: [dashboard] },
    });
    await page.goto('/life/dashboard');

    const widget = page.getByRole('region', { name: 'Life events' });
    await expect(widget.getByRole('link', { name: 'Muñeca rota' })).toHaveAttribute('href', /entry=902/);
    await expect(widget).toContainText('March 2, 2026 · Health · Very hard');
    await expect(widget).toContainText('2026 so far: achievements 0 · misfortunes 1');
    await widget.getByRole('link', { name: 'Open the life timeline' }).click();
    await expect(page).toHaveURL(/\/life\/timeline$/);
  });
});
