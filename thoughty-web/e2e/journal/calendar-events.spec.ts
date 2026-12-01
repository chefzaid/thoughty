import AxeBuilder from '../support/axe';
import { test, expect, type Page } from '../support/test';
import { setupMockApp } from '../support/mockApp';
import { goToView } from '../support/navigation';
import type { MockCalendarEvent } from '../support/mockApp.routes.calendar-events';

const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:dinner@example',
  'SUMMARY:Dinner with Lina',
  'LOCATION:Le Petit Zinc',
  'DTSTART:20261122T183000Z',
  'DTEND:20261122T210000Z',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:market@example',
  'SUMMARY:Market',
  'DTSTART;VALUE=DATE:20261122',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:concert@example',
  'SUMMARY:Concert',
  'DTSTART:20261123T190000Z',
  'DTEND:20261123T213000Z',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:yoga@example',
  'SUMMARY:Yoga',
  'DTSTART:20261102T180000Z',
  'RRULE:FREQ=WEEKLY',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:birthday@example',
  'SUMMARY:Lina’s birthday',
  'DTSTART;VALUE=DATE:19901123',
  'RRULE:FREQ=YEARLY',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:stretch@example',
  'SUMMARY:Stretch',
  'DTSTART:20261102T080000Z',
  'RRULE:FREQ=HOURLY;INTERVAL=4',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

const TRIP: MockCalendarEvent = {
  id: 1,
  uid: 'trip@example',
  summary: 'Trip to Lyon',
  location: null,
  allDay: true,
  startsAt: null,
  endsAt: null,
  startDate: '2026-11-21',
  endDate: '2026-11-23',
  repeats: false,
};

/** Timed one-off events on 22 November 2026, in UTC (an hour before Paris). */
const timed = (id: number, summary: string, hour: number, location: string | null = null): MockCalendarEvent => ({
  id,
  uid: `${summary}@example`,
  summary,
  location,
  allDay: false,
  startsAt: `2026-11-22T${String(hour).padStart(2, '0')}:00:00.000Z`,
  endsAt: `2026-11-22T${String(hour + 1).padStart(2, '0')}:00:00.000Z`,
  startDate: null,
  endDate: null,
  repeats: false,
});
const YOGA: MockCalendarEvent = { ...timed(10, 'Yoga', 18), startsAt: '2026-11-02T18:00:00.000Z', endsAt: '2026-11-02T19:00:00.000Z', repeats: true, rule: { freq: 'WEEKLY', interval: 1 } };
const entryOn = (id: number, date: string, content: string) => ({ id, date, index: 1, content, tags: [], visibility: 'private' as const, diaryId: 1 });

async function expectNoAxeViolations(page: Page, selector: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include(selector)
    .analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Imported calendar', () => {
  test.use({ timezoneId: 'Europe/Paris' });

  test.beforeEach(async ({ page }) => {
    // 9:00 in Paris on 22 November 2026, the composer's day
    await page.clock.setFixedTime(new Date('2026-11-22T08:00:00Z'));
  });

  test('imports a calendar file and lists the composer day’s events, repeating ones included, each a question to write about', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true });
    // The server stamps the import with the page's fixed clock, not the runner's real one
    state.calendarNow = '2026-11-22T08:00:00.000Z';
    await page.goto('/journal');
    await expect(page.getByRole('textbox', { name: 'Date of the entry' })).toHaveValue('2026-11-22');
    await expect(page.getByRole('region', { name: 'On your calendar' })).toHaveCount(0);

    await goToView(page, 'Import/Export');
    const panel = page.getByRole('region', { name: 'Calendar', exact: true });
    await expect(panel.getByText('No calendar imported yet.')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Remove imported events' })).toHaveCount(0);
    await panel.getByLabel('Choose a calendar file (.ics)').setInputFiles({ name: 'calendar.ics', mimeType: 'text/calendar', buffer: Buffer.from(ICS) });
    await expect(panel.getByText('Repeating events show on each day they fall on.', { exact: false })).toBeVisible();
    await expect(panel.getByRole('status')).toHaveText('Imported 5 events. 1 repeating event could not be read and was left out.');
    await expect(panel.getByText('5 imported events, last imported on November 22, 2026.')).toBeVisible();
    expect(state.calendarEvents.map((event) => event.summary)).toEqual(['Dinner with Lina', 'Market', 'Concert', 'Yoga', 'Lina’s birthday']);
    await expectNoAxeViolations(page, 'section[aria-labelledby="calendar-import-title"]');

    await goToView(page, 'Journal');
    const events = page.getByRole('region', { name: 'On your calendar' });
    await expect(events.getByRole('listitem')).toHaveText([
      /^All day\s*Market\s*Write about it$/,
      /^7:30\s*–\s*10:00\s*PM\s*Dinner with Lina\s*Le Petit Zinc\s*Write about it$/,
    ]);
    await expectNoAxeViolations(page, '.composer-calendar-events');

    const writing = page.getByPlaceholder('What\'s on your mind?');
    await writing.fill('A slow Sunday.');
    await events.getByRole('button', { name: 'Write about “Dinner with Lina”' }).click();
    await expect(writing).toHaveValue('A slow Sunday.\n\nDinner with Lina: how was it?');

    // Another day of the composer shows that day's events
    const date = page.getByRole('textbox', { name: 'Date of the entry' });
    await date.fill('2026-11-23');
    await date.press('Escape');
    // The yearly birthday and the weekly class fall on this Monday, marked as repeating
    await expect(events.getByRole('listitem')).toHaveText([
      /^All day\s*Lina’s birthday\s*Write about it$/,
      /^7:00\s*PM\s*Yoga\s*Write about it$/,
      /^8:00\s*–\s*10:30\s*PM\s*Concert\s*Write about it$/,
    ]);
    await expect(events.getByRole('img', { name: 'Repeats' })).toHaveCount(2);
    await expect(events.getByRole('listitem').nth(1).getByRole('img', { name: 'Repeats' })).toBeVisible();
    await expectNoAxeViolations(page, '.composer-calendar-events');
    await events.getByRole('button', { name: 'Write about “Yoga”' }).click();
    await expect(writing).toHaveValue('A slow Sunday.\n\nDinner with Lina: how was it?\n\nYoga: how was it?');
    // A week later, the class again
    await date.fill('2026-11-30');
    await date.press('Escape');
    await expect(events.getByRole('listitem')).toHaveText([/^7:00\s*PM\s*Yoga\s*Write about it$/]);
    await date.fill('2026-11-24');
    await date.press('Escape');
    await expect(events).toHaveCount(0);
  });

  test('says why a file is refused and removes every imported event once confirmed, in French and the light theme', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, calendarEvents: [TRIP], config: { language: 'fr', theme: 'light' } });
    // The calendar was imported on the page's fixed day, not the runner's real one
    state.calendarImportedAt = '2026-11-22T08:00:00.000Z';
    await page.goto('/journal');
    const events = page.getByRole('region', { name: 'Dans votre agenda' });
    await expect(events.getByRole('listitem')).toHaveText([/^Toute la journée\s*Trip to Lyon\s*En parler$/]);
    await expectNoAxeViolations(page, '.composer-calendar-events');

    await goToView(page, 'Import/Export', 'fr');
    const panel = page.getByRole('region', { name: 'Agenda', exact: true });
    await expect(panel.getByText('1 événement importé, dernier import le 22 novembre 2026.', { exact: true })).toBeVisible();
    await panel.getByLabel('Choisir un fichier d’agenda (.ics)').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    await expect(panel.getByRole('alert')).toHaveText('Ce fichier n’est pas un calendrier. Choisissez un fichier .ics exporté depuis votre application d’agenda.');
    await expectNoAxeViolations(page, 'section[aria-labelledby="calendar-import-title"]');

    await panel.getByRole('button', { name: 'Retirer les événements importés' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Retirer les événements importés ?' });
    await dialog.getByRole('button', { name: 'Retirer les événements importés' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(panel.getByRole('status')).toHaveText('Les événements importés ont été retirés.');
    await expect(panel.getByText('Aucun agenda importé pour l’instant.')).toBeVisible();
    expect(state.calendarEvents).toEqual([]);

    await goToView(page, 'Journal', 'fr');
    await expect(page.getByRole('textbox', { name: 'Date de l’entrée' })).toBeVisible();
    await expect(events).toHaveCount(0);
  });

  test('shows each journal day’s events under its date from one request, the first three with the rest a click away', async ({ page }) => {
    await setupMockApp(page, {
      startAuthenticated: true,
      calendarEvents: [TRIP, YOGA, timed(11, 'Standup', 8), timed(12, 'Lunch with Sam', 11, 'Canteen'), timed(13, 'Review', 14)],
      initialEntries: [
        entryOn(31, '2026-11-23', 'A Monday of rain.'),
        entryOn(32, '2026-11-22', 'A busy Sunday.'),
        entryOn(33, '2026-11-20', 'A quiet Friday.'),
      ],
    });
    const dayRequests: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname === '/api/calendar/days') dayRequests.push(url.searchParams.get('dates') ?? '');
    });
    await page.goto('/journal');

    const sunday = page.getByRole('article').filter({ hasText: 'A busy Sunday.' });
    const sundayEvents = sunday.getByRole('region', { name: 'On your calendar' });
    await expect(sundayEvents.getByRole('listitem')).toHaveText([
      /^All day\s*Trip to Lyon$/,
      /^9:00\s*–\s*10:00\s*AM\s*Standup$/,
      /^12:00\s*–\s*1:00\s*PM\s*Lunch with Sam\s*Canteen$/,
    ]);
    await expect(sundayEvents.getByText('Lunch with Sam')).toHaveClass(/privacy-text/);
    await expectNoAxeViolations(page, '.journal-day-events');
    const more = sundayEvents.getByRole('button', { name: 'Show 1 more event' });
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.click();
    await expect(sundayEvents.getByRole('listitem')).toHaveCount(4);
    await expect(sundayEvents.getByRole('listitem').last()).toHaveText(/^3:00\s*–\s*4:00\s*PM\s*Review$/);
    await expectNoAxeViolations(page, '.journal-day-events');
    await sundayEvents.getByRole('button', { name: 'Show fewer events', expanded: true }).click();
    await expect(sundayEvents.getByRole('listitem')).toHaveCount(3);

    // The trip's last day and the weekly class on Monday; nothing on the Friday
    const monday = page.getByRole('article').filter({ hasText: 'A Monday of rain.' });
    await expect(monday.getByRole('region', { name: 'On your calendar' }).getByRole('listitem')).toHaveText([
      /^All day\s*Trip to Lyon$/,
      /^7:00\s*–\s*8:00\s*PM\s*Yoga$/,
    ]);
    await expect(monday.getByRole('img', { name: 'Repeats' })).toBeVisible();
    await expect(page.getByRole('article').filter({ hasText: 'A quiet Friday.' }).getByRole('region')).toHaveCount(0);
    // No Write about it in the journal: that is the composer's
    await expect(monday.getByRole('button', { name: /Write about/ })).toHaveCount(0);
    expect(dayRequests).toEqual(['2026-11-20,2026-11-22,2026-11-23']);
  });

  test('asks nothing for the journal’s days without an imported calendar', async ({ page }) => {
    const dayRequests: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/calendar/days') dayRequests.push(request.url());
    });
    await setupMockApp(page, { startAuthenticated: true, initialEntries: [entryOn(41, '2026-11-22', 'A busy Sunday.')] });
    await page.goto('/journal');
    await expect(page.getByText('A busy Sunday.')).toBeVisible();
    await expect(page.getByRole('article').getByRole('region')).toHaveCount(0);
    expect(dayRequests).toEqual([]);
  });

  test('shows a journal day’s events in French in the light theme', async ({ page }) => {
    await setupMockApp(page, {
      startAuthenticated: true,
      calendarEvents: [TRIP],
      config: { language: 'fr', theme: 'light' },
      initialEntries: [entryOn(41, '2026-11-22', 'Un dimanche chargé.')],
    });
    await page.goto('/journal');
    const day = page.getByRole('article').filter({ hasText: 'Un dimanche chargé.' }).getByRole('region', { name: 'Dans votre agenda' });
    await expect(day.getByRole('listitem')).toHaveText([/^Toute la journée\s*Trip to Lyon$/]);
    await expectNoAxeViolations(page, '.journal-day-events');
  });
});
