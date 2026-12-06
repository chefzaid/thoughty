import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect, test, type Page } from '../support/test';

/**
 * Profile › Time and calendar (ADR 0030): the time zone and the first day of the week follow the browser until the
 * writer chooses; the server hears what the browser reads, moves weekly Life tracking values to the writer's weeks,
 * and every reminder follows the zone. In English, French and Spanish, in a browser outside Paris and in a
 * Sunday-first locale, with axe.
 */
const NOW = new Date('2026-06-15T10:00:00Z');
const at = '2026-06-01T09:00:00.000Z';

/** A Health area with a weekly number, Runs, and its value for the Monday week from 2 March 2026. */
const LIFE: MockLifeOptions = {
  areas: [{ id: 1, name: 'Health', icon: '🏃', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
  metrics: [{
    id: 9, areaId: 1, subAreaId: null, name: 'Runs', type: 'number', frequency: 'week', minValue: null, maxValue: null, unit: null,
    labels: [], helpText: null, direction: 'higher', position: 0, archived: false,
  }],
  values: [{ metricId: 9, period: '2026-03-02', value: 3, text: null, notApplicable: false }],
};

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include('#profile-time-calendar').analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Time and calendar in a New York browser with Sunday-first weeks', () => {
  test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

  test('follows the browser, tells the server, moves weekly values to Sunday weeks, and keeps a choice', async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { lifeTracking: true },
      calendar: { weekStart: null },
      life: LIFE,
    });
    await page.goto('/profile');

    // The browser's zone and first day reach the server, which moves the Monday week to the Sunday before it
    await expect.poll(() => state.calendar).toMatchObject({ deviceTimeZone: 'America/New_York', deviceWeekStart: 'sunday' });
    expect(state.life.values).toEqual([expect.objectContaining({ metricId: 9, period: '2026-03-01', value: 3 })]);

    const section = page.getByRole('region', { name: 'Time and calendar' });
    await expect(section.getByRole('radio', { name: 'This device’s time zone (America/New York)' })).toBeChecked();
    await expect(section.getByLabel('Week starts on')).toHaveValue('');
    await expect(section.getByRole('option', { name: 'This device’s first day (Sunday)' })).toBeAttached();
    await expect(section.getByText('In use: America/New York, weeks from Sunday.')).toBeVisible();
    await expectAccessible(page);

    // The area's weekly grid starts its weeks on Sunday: the value is in week 9, from 1 March
    await page.goto('/life/1');
    await expect(page.getByRole('textbox', { name: 'Runs, week 9 of 2026, from March 1, 2026' })).toHaveValue('3');
    // The journal's calendar too
    await page.goto('/journal?diary=all&layout=calendar');
    await expect(page.getByRole('columnheader').first()).toHaveText('SunSunday');

    // Tokyo and Monday weeks, chosen in Profile: the value goes back to its Monday week, and the reminders follow Tokyo
    await page.goto('/profile');
    await section.getByRole('radio', { name: 'Another time zone' }).check();
    const search = section.getByRole('combobox', { name: 'Search time zones' });
    await search.fill('Atlantis');
    await section.getByRole('button', { name: 'Save time and calendar' }).click();
    await expect(section.getByRole('alert')).toHaveText('Pick a time zone from the list.');
    await search.fill('asia/tokyo');
    await section.getByLabel('Week starts on').selectOption('monday');
    await section.getByRole('button', { name: 'Save time and calendar' }).click();
    await expect(section.getByRole('status')).toHaveText('Time and calendar saved.');
    expect(state.calendar).toMatchObject({ timeZone: 'Asia/Tokyo', weekStart: 'monday' });
    expect(state.life.values).toEqual([expect.objectContaining({ period: '2026-03-02' })]);
    await expect(section.getByText('In use: Asia/Tokyo, weeks from Monday.')).toBeVisible();

    const reminder = page.getByRole('region', { name: 'On this day by email' });
    await reminder.getByRole('switch', { name: 'Email me “On this day”' }).click();
    await expect(reminder.getByText('Times are in your time zone, Asia/Tokyo, set in Profile under Time and calendar.')).toBeVisible();
    expect(state.onThisDayEmail).toMatchObject({ enabled: true, timeZone: 'Asia/Tokyo' });

    // A reload keeps the choice, whatever the browser reads
    await page.reload();
    await expect(section.getByRole('combobox', { name: 'Search time zones' })).toHaveValue('Asia/Tokyo');
    await expect(section.getByLabel('Week starts on')).toHaveValue('monday');
    await page.goto('/journal?diary=all&layout=calendar');
    await expect(page.getByRole('columnheader').first()).toHaveText('MonMonday');
  });
});

test.describe('Time and calendar in a French browser', () => {
  test.use({ timezoneId: 'Europe/Paris', locale: 'fr-FR' });

  test('follows a French browser’s Monday, and goes back to the device in French', async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    const { state } = await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'fr' },
      calendar: { timeZone: 'Asia/Tokyo', weekStart: 'saturday' },
    });
    await page.goto('/profile');

    const section = page.getByRole('region', { name: 'Heure et calendrier' });
    await expect(section.getByRole('radio', { name: 'Un autre fuseau horaire' })).toBeChecked();
    await expect(section.getByText('En usage : Asia/Tokyo, semaines à partir du samedi.')).toBeVisible();
    await expectAccessible(page);

    await section.getByRole('radio', { name: 'Le fuseau horaire de cet appareil (Europe/Paris)' }).check();
    await section.getByLabel('La semaine commence le').selectOption('');
    await section.getByRole('button', { name: 'Enregistrer l’heure et le calendrier' }).click();
    await expect(section.getByRole('status')).toHaveText('Heure et calendrier enregistrés.');
    expect(state.calendar).toMatchObject({ timeZone: null, weekStart: null, deviceTimeZone: 'Europe/Paris' });
    await expect(section.getByText('En usage : Europe/Paris, semaines à partir du lundi.')).toBeVisible();
  });

});

test.describe('Time and calendar in a Spanish browser', () => {
  test.use({ timezoneId: 'Europe/Madrid', locale: 'es-ES' });

  test('chooses a zone and a first day in Spanish', async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    const { state } = await setupMockApp(page, { startAuthenticated: true, config: { language: 'es' } });
    await page.goto('/profile');

    const section = page.getByRole('region', { name: 'Hora y calendario' });
    await section.getByRole('radio', { name: 'Otra zona horaria' }).check();
    await section.getByRole('combobox', { name: 'Buscar zonas horarias' }).fill('America/Mexico_City');
    await section.getByLabel('La semana empieza el').selectOption('sunday');
    await section.getByRole('button', { name: 'Guardar hora y calendario' }).click();
    await expect(section.getByRole('status')).toHaveText('Hora y calendario guardados.');
    expect(state.calendar).toMatchObject({ timeZone: 'America/Mexico_City', weekStart: 'sunday' });
    await expect(section.getByText('En uso: America/Mexico City, semanas desde el domingo.')).toBeVisible();
    await expectAccessible(page);
  });
});
