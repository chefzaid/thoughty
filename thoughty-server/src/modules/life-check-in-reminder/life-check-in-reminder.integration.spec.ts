import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeCheckInReflection, LifeCheckInReminder, LifeEntryLink, LifeLog, LifeLogField, LifeLogItem, LifeMetric, LifeMetricValue, LifeSubArea, Setting, User } from '@/database/entities';
import type { RenderedEmail } from '@/modules/auth/services/email.service';
import { ConfigService } from '@/modules/config';
import { LifeAreasService } from '@/modules/life/life-areas.service';
import { LifeCheckInReflectionsService } from '@/modules/life/life-check-in-reflections.service';
import { LifeCheckInService } from '@/modules/life/life-check-in.service';
import { LifeEntryLinksService } from '@/modules/life/life-entry-links.service';
import { LifeLogItemsService } from '@/modules/life/life-log-items.service';
import { LifeLogsService } from '@/modules/life/life-logs.service';
import { LifeMetricsService } from '@/modules/life/life-metrics.service';
import { LifeValuesService } from '@/modules/life/life-values.service';
import { LifeCountersService } from '@/modules/life/life-counters';
import { LifeLogFeedsService } from '@/modules/life/life-log-feeds';
import { LifeCheckInReminderDeliveryService, LifeCheckInReminderPushChannel } from './life-check-in-reminder-delivery.service';
import { LifeCheckInReminderService } from './life-check-in-reminder.service';
import { WritersCalendarService } from '@/modules/writers-calendar';

const SECRET = 'c'.repeat(48);
// 18:00 UTC on Thursday 31 December 2026 is 19:00 in Paris, the default hour: the day, the month and the year end
const NEW_YEARS_EVE_IN_PARIS = new Date('2026-12-31T18:00:00Z');

describePostgres('PostgreSQL check-in reminder', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let reminders: LifeCheckInReminderService;
  let delivery: LifeCheckInReminderDeliveryService;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let sent: Array<{ to: string; email: RenderedEmail }>;
  let pushed: unknown[];
  let writerId: number;
  let calendar: WritersCalendarService;
  let checkIn: LifeCheckInService;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    calendar = new WritersCalendarService(dataSource);
    const emailService = {
      isConfigured: () => true,
      sendRenderedEmail: async (to: string, email: RenderedEmail) => { sent.push({ to, email }); },
    };
    const pushDelivery = {
      isConfigured: () => true,
      sendToUser: async (_userId: number, notification: unknown) => { pushed.push(notification); return 1; },
    };
    const devices = { hasDevices: async () => true };
    const nestConfig = { get: (key: string, fallback?: string) => ({ UNSUBSCRIBE_SECRET: SECRET, FRONTEND_URL: 'https://thoughty.example.com' })[key] ?? fallback };
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    values = new LifeValuesService(dataSource.getRepository(LifeMetricValue), areas, metrics, new LifeCountersService(dataSource.getRepository(LifeMetric), calendar), calendar, new LifeLogFeedsService(dataSource.getRepository(LifeMetric), calendar));
    const logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    const links = new LifeEntryLinksService(dataSource.getRepository(LifeEntryLink), areas, metrics, new LifeLogItemsService(dataSource.getRepository(LifeLogItem), logs), logs, calendar);
    checkIn = new LifeCheckInService(
      dataSource.getRepository(LifeMetric), areas, metrics, values, links, new LifeCheckInReflectionsService(dataSource.getRepository(LifeCheckInReflection)), calendar,
    );
    reminders = new LifeCheckInReminderService(
      dataSource.getRepository(LifeCheckInReminder), dataSource.getRepository(User), emailService as never, pushDelivery as never, devices as never, calendar,
    );
    delivery = new LifeCheckInReminderDeliveryService(
      dataSource,
      checkIn,
      { isEnabled: async () => true } as never,
      new ConfigService(dataSource.getRepository(Setting)),
      emailService as never,
      nestConfig as never,
      new LifeCheckInReminderPushChannel(dataSource.getRepository(LifeCheckInReminder), pushDelivery as never, devices as never),
    );
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    sent = [];
    pushed = [];
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com', emailVerified: true })).id;
    await dataSource.query(`INSERT INTO settings (user_id, key, value) VALUES ($1, 'lifeTracking', 'true'), ($1, 'language', 'fr')`, [writerId]);
    const life = await areas.create(writerId, { name: 'Life' });
    await metrics.create(writerId, life.id, { name: 'Happiness', type: 'rating', frequency: 'month' });
    await metrics.create(writerId, life.id, { name: 'Sleep', type: 'duration', frequency: 'day' });
  });

  const dueAt = (when: Date) => dataSource.query('UPDATE life_check_in_reminders SET next_send_at = $2 WHERE user_id = $1', [writerId, when]);

  it('emails and notifies on a day periods end without their values, once a day, and moves to the next day', async () => {
    await reminders.update(writerId, { enabled: true, push: true, deliveryHour: 19 });
    await dueAt(new Date('2026-12-31T17:59:00Z'));

    await expect(delivery.deliverDue(NEW_YEARS_EVE_IN_PARIS)).resolves.toBe(1);
    expect(sent.map((item) => item.to)).toEqual(['writer@example.com']);
    expect(sent[0].email.text).toContain('2 valeurs restent à remplir.');
    expect(pushed).toEqual([expect.objectContaining({ url: '/life/check-in', body: '2 valeurs restent à remplir.' })]);
    const [row] = await dataSource.query(`SELECT to_char(last_sent_on, 'YYYY-MM-DD') AS "lastSentOn", next_send_at AS "nextSendAt" FROM life_check_in_reminders`);
    expect(row).toEqual({ lastSentOn: '2026-12-31', nextSendAt: new Date('2027-01-01T18:00:00Z') });

    // The same day again: nothing more
    await dueAt(new Date('2026-12-31T18:30:00Z'));
    await expect(delivery.deliverDue(new Date('2026-12-31T18:40:00Z'))).resolves.toBe(0);
  });

  it('stays quiet once the values are in, and notifies without email when only notifications are on', async () => {
    await reminders.update(writerId, { enabled: false, push: true, deliveryHour: 19 });
    await dataSource.query(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth) VALUES ($1, 'https://fcm.googleapis.com/fcm/send/abc', 'key', 'auth')`,
      [writerId],
    );
    await expect(reminders.get(writerId)).resolves.toMatchObject({ enabled: false, push: true, pushAvailable: true, nextSendAt: expect.any(String) });
    await dueAt(new Date('2026-12-31T17:59:00Z'));
    const [happiness, sleep] = (await metrics.describeArea(writerId, 1)).metrics;
    await values.set(writerId, happiness.id, '2026-12', { value: 4 });
    await expect(delivery.deliverDue(NEW_YEARS_EVE_IN_PARIS)).resolves.toBe(1);
    expect(sent).toEqual([]);
    expect(pushed).toHaveLength(1);

    await values.set(writerId, sleep.id, '2027-01-01', { value: 8 });
    await dueAt(new Date('2027-01-01T17:59:00Z'));
    await expect(delivery.deliverDue(new Date('2027-01-01T18:00:00Z'))).resolves.toBe(0);
  });

  it('follows the writer’s time zone and week start: weekly values wait until the last day of their week', async () => {
    const life = await areas.create(writerId, { name: 'Week' });
    const sport = await metrics.create(writerId, life.id, { name: 'Sport', type: 'number', frequency: 'week' });
    await reminders.update(writerId, { enabled: true, push: false, deliveryHour: 19 });
    // A New York browser with Sunday-first weeks: the reminder moves to 19:00 there
    await calendar.reportDevice(writerId, { timeZone: 'America/New_York', weekStart: 'sunday' });
    const [moved] = await dataSource.query('SELECT time_zone AS "timeZone", next_send_at AS "nextSendAt" FROM life_check_in_reminders');
    expect(moved.timeZone).toBe('America/New_York');
    expect(new Date(moved.nextSendAt).getUTCHours()).toBe(0);
    await expect(reminders.get(writerId)).resolves.toMatchObject({ timeZone: 'America/New_York' });

    // Saturday 2 January 2027 ends the week from Sunday 27 December, so the weekly value waits that evening, as the daily one
    await expect(checkIn.dueCount(writerId, '2027-01-02')).resolves.toBe(2);
    await values.set(writerId, sport.id, '2026-12-27', { value: 2 });
    await expect(checkIn.dueCount(writerId, '2027-01-02')).resolves.toBe(1);
    const [stored] = await dataSource.query(`SELECT to_char(period_start, 'YYYY-MM-DD') AS "periodStart" FROM life_metric_values WHERE metric_id = $1`, [sport.id]);
    expect(stored).toEqual({ periodStart: '2026-12-27' });
  });
});
