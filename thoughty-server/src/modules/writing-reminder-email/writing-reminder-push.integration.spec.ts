import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { Diary, DiaryWritingReminder, Entry, PushSubscription, Setting, User, WritingReminderEmail } from '@/database/entities';
import { runWithClientSoftware } from '@/modules/auth/account-activity/client-software';
import { ConfigService } from '@/modules/config';
import { PushDeliveryService } from '@/modules/push-notifications/push-delivery.service';
import { PushDevicesService } from '@/modules/push-notifications/push-devices.service';
import { StatsStreakService } from '@/modules/stats/stats-streak.service';
import { DiaryWritingReminderDeliveryService } from './diary-writing-reminder-delivery.service';
import { WritingReminderDeliveryService } from './writing-reminder-delivery.service';
import { WritingReminderPushChannel } from './writing-reminder-push';

// 19:00 UTC on 22 November 2026 is 20:00 in Paris, the default hour, on winter time.
const EVENING_IN_PARIS = new Date('2026-11-22T19:00:00Z');
const PHONE = 'https://fcm.googleapis.com/fcm/send/phone';
const LAPTOP = 'https://updates.push.services.mozilla.com/wpush/v2/laptop';
const keys = { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u', auth: 'tBHItJI5svbpez7KI4CCXg' };

interface Sent {
  endpoint: string;
  payload: { title: string; body: string; url: string; tag: string };
  options: { ttl: number; topic: string };
}

describePostgres('PostgreSQL writing reminder on devices', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let devices: PushDevicesService;
  let delivery: WritingReminderDeliveryService;
  let diaryDelivery: DiaryWritingReminderDeliveryService;
  let pushed: Sent[];
  let emailed: string[];
  /** Endpoints whose push service answers 410 Gone. */
  let gone: Set<string>;
  let writerId: number;
  let otherId: number;
  let home: Diary;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    const sender = {
      vapid: { publicKey: 'BPublic', privateKey: 'private', subject: 'mailto:ops@example.com' },
      send: async (target: { endpoint: string }, payload: string, options: Sent['options']) => {
        if (gone.has(target.endpoint)) throw Object.assign(new Error('Gone'), { statusCode: 410 });
        pushed.push({ endpoint: target.endpoint, payload: JSON.parse(payload) as Sent['payload'], options });
      },
    };
    const subscriptions = dataSource.getRepository(PushSubscription);
    devices = new PushDevicesService(subscriptions, sender as never, appSettingsWith());
    const channel = new WritingReminderPushChannel(new PushDeliveryService(subscriptions, sender as never), devices);
    const emailService = {
      isConfigured: () => true,
      sendRenderedEmail: async (to: string) => {
        emailed.push(to);
      },
    };
    const nestConfig = { get: (key: string, fallback?: string) => ({ UNSUBSCRIBE_SECRET: 'w'.repeat(48), FRONTEND_URL: 'https://thoughty.example.com' })[key] ?? fallback };
    const streaks = new StatsStreakService(dataSource.getRepository(Entry));
    const config = new ConfigService(dataSource.getRepository(Setting));
    delivery = new WritingReminderDeliveryService(
      dataSource, streaks, config, emailService as never, nestConfig as never, dataSource.getRepository(DiaryWritingReminder), channel,
    );
    diaryDelivery = new DiaryWritingReminderDeliveryService(dataSource, streaks, config, emailService as never, nestConfig as never, channel);
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    pushed = [];
    emailed = [];
    gone = new Set();
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com', emailVerified: true })).id;
    otherId = (await dataSource.getRepository(User).save({ username: 'other', email: 'other@example.com', emailVerified: true })).id;
    home = await dataSource.getRepository(Diary).save({ userId: writerId, name: 'Home', position: 0 });
  });

  /** The writing reminder's schedule, saved as Profile does before a device is turned on: email off, 8 PM in Paris. */
  const saveSchedule = (enabled = false, diaryId: number | null = null) =>
    dataSource.getRepository(WritingReminderEmail).save({
      userId: writerId, enabled, deliveryHour: 20, timeZone: 'Europe/Paris', diaryId, nextSendAt: EVENING_IN_PARIS,
    });
  const addDevice = (endpoint: string, userId = writerId, software = { browser: 'Chrome', system: 'Android' }) =>
    runWithClientSoftware(software, () => devices.add(userId, { endpoint, keys }));

  it('keeps one row per device, refreshes its keys when turned on again, and moves it to the writer who turned it on last', async () => {
    await addDevice(PHONE);
    await addDevice(LAPTOP, writerId, { browser: 'Firefox', system: 'Linux' });
    const first = (await devices.list(writerId)).devices;
    expect(first.map(({ browser, system }) => [browser, system])).toEqual([['Chrome', 'Android'], ['Firefox', 'Linux']]);

    await runWithClientSoftware({ browser: 'Chrome', system: 'Android' }, () => devices.add(writerId, { endpoint: PHONE, keys: { ...keys, auth: 'newSecret0123456789abc' } }));
    expect(await dataSource.query('SELECT auth FROM push_subscriptions WHERE endpoint = $1', [PHONE])).toEqual([{ auth: 'newSecret0123456789abc' }]);
    expect((await devices.list(writerId)).devices[0]).toEqual(first[0]);

    await addDevice(PHONE, otherId);
    expect((await devices.list(writerId)).devices.map((device) => device.browser)).toEqual(['Firefox']);
    expect((await devices.list(otherId)).devices).toHaveLength(1);

    await devices.remove(writerId, (await devices.list(writerId)).devices[0].id);
    await expect(devices.hasDevices(writerId)).resolves.toBe(false);
  });

  it('reminds the devices on the reminder’s schedule with the email off, and only on a day not yet written', async () => {
    await saveSchedule(false, home.id);
    await addDevice(PHONE);
    await addDevice(LAPTOP);
    await dataSource.getRepository(Entry).save({ userId: writerId, diaryId: home.id, date: '2026-11-21', index: 1, tags: [], content: 'x', visibility: 'private' });

    await expect(delivery.deliverDue(EVENING_IN_PARIS)).resolves.toBe(1);

    expect(emailed).toEqual([]);
    expect(pushed.map((sent) => sent.endpoint).sort()).toEqual([PHONE, LAPTOP].sort());
    expect(pushed[0].payload).toEqual({
      title: 'Time to write',
      body: 'You have written 1 day in a row. An entry today keeps it going.',
      url: `/journal?diary=${home.id}`,
      tag: `writing-reminder-${home.id}`,
    });
    // Kept for an offline device until the writer's day is over, counted from the real clock
    expect(pushed[0].options).toEqual({ ttl: expect.any(Number), topic: 'writing-reminder' });

    // Tomorrow, written already: nothing
    await dataSource.getRepository(Entry).save({ userId: writerId, diaryId: home.id, date: '2026-11-23', index: 1, tags: [], content: 'x', visibility: 'private' });
    await expect(delivery.deliverDue(new Date('2026-11-23T19:00:00Z'))).resolves.toBe(0);
    expect(pushed).toHaveLength(2);
  });

  it('sends the email and the notification when both are on, and neither once both are off', async () => {
    await saveSchedule(true);
    await addDevice(PHONE);
    await expect(delivery.deliverDue(EVENING_IN_PARIS)).resolves.toBe(1);
    expect(emailed).toEqual(['writer@example.com']);
    expect(pushed).toHaveLength(1);

    await dataSource.getRepository(WritingReminderEmail).update({ userId: writerId }, { enabled: false });
    await devices.remove(writerId, (await devices.list(writerId)).devices[0].id);
    await expect(delivery.deliverDue(new Date('2026-11-23T19:00:00Z'))).resolves.toBe(0);
    expect(pushed).toHaveLength(1);
  });

  it('removes a device its push service answers 410 for, keeping the others', async () => {
    await saveSchedule();
    await addDevice(PHONE);
    await addDevice(LAPTOP);
    gone.add(PHONE);

    await expect(delivery.deliverDue(EVENING_IN_PARIS)).resolves.toBe(1);

    expect(pushed.map((sent) => sent.endpoint)).toEqual([LAPTOP]);
    expect(await dataSource.query('SELECT endpoint FROM push_subscriptions')).toEqual([{ endpoint: LAPTOP }]);
  });

  it('reminds the devices about a diary at its own hour', async () => {
    await saveSchedule();
    await addDevice(PHONE);
    await dataSource.getRepository(DiaryWritingReminder).save({
      diaryId: home.id, userId: writerId, deliveryHour: 7, timeZone: 'Europe/Paris', nextSendAt: new Date('2026-11-23T06:00:00Z'),
    });

    await expect(diaryDelivery.deliverDue(new Date('2026-11-23T06:00:00Z'))).resolves.toBe(1);
    expect(pushed[0].payload.url).toBe(`/journal?diary=${home.id}`);
  });

  it('forgets the devices with the account', async () => {
    await addDevice(PHONE);
    await dataSource.getRepository(User).delete(writerId);

    expect(await dataSource.query('SELECT COUNT(*)::int AS count FROM push_subscriptions')).toEqual([{ count: 0 }]);
  });
});
