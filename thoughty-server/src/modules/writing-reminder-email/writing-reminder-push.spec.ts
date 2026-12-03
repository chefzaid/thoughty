import { buildWritingReminderPush, HAS_PUSH_DEVICE_SQL, secondsLeftInDay, WritingReminderPushChannel } from './writing-reminder-push';

const reminder = (diaryId: number | null, currentStreak: number) => ({ diaryId, currentStreak, source: 'account' as const });

describe('buildWritingReminderPush', () => {
  it('says "Time to write" with the streak an entry today keeps, opening the composer on the diary', () => {
    expect(buildWritingReminderPush(reminder(4, 3), { language: 'en', quietMode: false })).toEqual({
      title: 'Time to write',
      body: 'You have written 3 days in a row. An entry today keeps it going.',
      url: '/journal?diary=4',
      tag: 'writing-reminder-4',
    });
  });

  it('leaves the streak out in quiet mode and without one, and writes in French', () => {
    expect(buildWritingReminderPush(reminder(null, 3), { language: 'en', quietMode: true })).toEqual({
      title: 'Time to write',
      body: 'You haven’t written today yet. A few lines are enough.',
      url: '/journal',
      tag: 'writing-reminder-all',
    });
    expect(buildWritingReminderPush(reminder(null, 0), { language: 'fr', quietMode: false })).toMatchObject({
      title: 'Un moment pour écrire',
      body: 'Vous n’avez pas encore écrit aujourd’hui. Quelques lignes suffisent.',
    });
    expect(buildWritingReminderPush(reminder(2, 1), { language: 'fr', quietMode: false }).body).toBe(
      'Vous avez écrit 1 jour d’affilée. Une entrée aujourd’hui prolonge la série.',
    );
  });

  it('writes in Spanish', () => {
    expect(buildWritingReminderPush(reminder(null, 0), { language: 'es', quietMode: false })).toMatchObject({
      title: 'Un momento para escribir',
      body: 'Todavía no has escrito hoy. Bastan unas líneas.',
    });
    expect(buildWritingReminderPush(reminder(2, 4), { language: 'es', quietMode: false }).body).toBe(
      'Has escrito 4 días seguidos. Una entrada hoy mantiene la racha.',
    );
  });
});

describe('secondsLeftInDay', () => {
  it('keeps the reminder until the writer’s midnight, and at least a minute', () => {
    // 19:00 UTC is 20:00 in Paris: four hours to midnight
    expect(secondsLeftInDay(new Date('2026-11-22T19:00:00Z'), 'Europe/Paris')).toBe(4 * 3600);
    expect(secondsLeftInDay(new Date('2026-11-22T22:59:30Z'), 'Europe/Paris')).toBe(60);
  });
});

describe('WritingReminderPushChannel', () => {
  const delivery = { isConfigured: jest.fn(), sendToUser: jest.fn() };
  const devices = { hasDevices: jest.fn() };
  const channel = new WritingReminderPushChannel(delivery as never, devices as never);
  const due = { userId: 3, diaryId: 4, timeZone: 'Europe/Paris', localDate: '2026-11-22' };
  const context = { language: 'en' as const, quietMode: false, frontendUrl: 'https://thoughty.example.com' };

  beforeEach(() => jest.resetAllMocks());

  it('is ready only with VAPID keys and a device', async () => {
    delivery.isConfigured.mockReturnValue(false);
    devices.hasDevices.mockResolvedValue(true);
    await expect(channel.isReady(3)).resolves.toBe(false);
    expect(devices.hasDevices).not.toHaveBeenCalled();

    delivery.isConfigured.mockReturnValue(true);
    await expect(channel.isReady(3)).resolves.toBe(true);
    devices.hasDevices.mockResolvedValue(false);
    await expect(channel.isReady(3)).resolves.toBe(false);
  });

  it('sends the reminder to the writer’s devices until their day is over, under one topic', async () => {
    delivery.sendToUser.mockResolvedValue(2);

    await expect(channel.send(reminder(4, 3), due, context)).resolves.toBe(true);

    const [userId, payload, options] = delivery.sendToUser.mock.calls[0];
    expect(userId).toBe(3);
    expect(payload).toMatchObject({ title: 'Time to write', url: '/journal?diary=4' });
    expect(options.topic).toBe('writing-reminder');
    expect(options.ttl).toBeGreaterThanOrEqual(60);
    expect(options.ttl).toBeLessThanOrEqual(25 * 3600);

    delivery.sendToUser.mockResolvedValue(0);
    await expect(channel.send(reminder(4, 3), due, context)).resolves.toBe(false);
  });

  it('finds the writers with a device from the reminder row', () => {
    expect(HAS_PUSH_DEVICE_SQL).toBe('EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = s.user_id)');
  });
});
