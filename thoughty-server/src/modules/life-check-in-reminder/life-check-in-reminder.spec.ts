import { Logger } from '@nestjs/common';
import { verifyEmailUnsubscribeToken } from '@/modules/opt-in-email/email-unsubscribe-token';
import { buildCheckInReminderEmail, buildCheckInReminderPush, CHECK_IN_PATH, checkInDueLine } from './life-check-in-reminder-content';
import { LifeCheckInReminderController } from './life-check-in-reminder.controller';
import { LifeCheckInReminderDeliveryService, LifeCheckInReminderPushChannel } from './life-check-in-reminder-delivery.service';
import { LifeCheckInReminderService } from './life-check-in-reminder.service';
import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';

const links = { frontendUrl: 'https://thoughty.test', unsubscribeUrl: 'https://thoughty.test/unsubscribe?token=t', oneClickUnsubscribeUrl: 'https://thoughty.test/api/email-unsubscribe?token=t' };

describe('check-in reminder content', () => {
  it('says how many values wait, in the writer’s language, and leaves the count out in quiet mode', () => {
    expect(checkInDueLine('en', 1)).toBe('1 value is still to fill in.');
    expect(checkInDueLine('fr', 3)).toBe('3 valeurs restent à remplir.');
    expect(checkInDueLine('es', 1)).toBe('Queda 1 valor por rellenar.');
    expect(checkInDueLine('en', 3, true)).toBeNull();
  });

  it('opens the check-in from the email and the notification, with nothing the writer recorded', () => {
    const email = buildCheckInReminderEmail({ ...links, language: 'en', reminder: { due: 2 } });
    expect(email.subject).toBe('Your Life tracking check-in');
    expect(email.html).toContain(`href="https://thoughty.test${CHECK_IN_PATH}"`);
    expect(email.text).toContain('2 values are still to fill in.');
    expect(email.headers).toEqual({ 'List-Unsubscribe': `<${links.oneClickUnsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' });
    const quiet = buildCheckInReminderEmail({ ...links, language: 'fr', quietMode: true, reminder: { due: 2 } });
    expect(quiet.text).not.toMatch(/\d valeurs/);

    expect(buildCheckInReminderPush({ due: 4 }, { language: 'es', quietMode: false })).toEqual({
      title: 'Hora de tu repaso', body: 'Quedan 4 valores por rellenar.', url: CHECK_IN_PATH, tag: 'life-check-in',
    });
    expect(buildCheckInReminderPush({ due: 4 }, { language: 'en', quietMode: true }).body).toMatch(/^A period you track ends today/);
  });
});

describe('LifeCheckInReminderService', () => {
  let reminders: { findOne: jest.Mock; upsert: jest.Mock };
  let service: LifeCheckInReminderService;
  const users = { findOne: jest.fn().mockResolvedValue({ id: 7, email: 'writer@example.com', emailVerified: true }) };
  const email = { isConfigured: jest.fn().mockReturnValue(true) };
  const push = { isConfigured: jest.fn().mockReturnValue(true) };
  const devices = { hasDevices: jest.fn().mockResolvedValue(true) };

  beforeEach(() => {
    reminders = { findOne: jest.fn().mockResolvedValue(null), upsert: jest.fn() };
    service = new LifeCheckInReminderService(reminders as never, users as never, email as never, push as never, devices as never, calendarDouble({ timeZone: 'Asia/Tokyo' }) as never);
  });

  it('is off until saved, at the default hour, and says which channels can reach the writer', async () => {
    await expect(service.get(7)).resolves.toEqual({
      enabled: false, push: false, deliveryHour: 19, timeZone: 'Asia/Tokyo', nextSendAt: null, emailAvailable: true, pushAvailable: true,
    });
    devices.hasDevices.mockResolvedValueOnce(false);
    await expect(service.get(7)).resolves.toMatchObject({ pushAvailable: false });
  });

  it('saves the whole setting with its next look, at the hour of the writer’s time zone', async () => {
    const next = new Date('2026-12-05T10:00:00Z');
    reminders.findOne.mockResolvedValue({ enabled: false, push: true, deliveryHour: 19, timeZone: 'Asia/Tokyo', nextSendAt: next });
    await expect(service.update(7, { enabled: false, push: true, deliveryHour: 19 })).resolves.toMatchObject({
      push: true, timeZone: 'Asia/Tokyo', nextSendAt: next.toISOString(),
    });
    expect(reminders.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 7, enabled: false, push: true, timeZone: 'Asia/Tokyo', diaryId: null, nextSendAt: expect.any(Date) }),
      ['userId'],
    );
    const nextSendAt = (reminders.upsert.mock.calls[0][0] as { nextSendAt: Date }).nextSendAt;
    // 19:00 in Tokyo is 10:00 UTC
    expect(nextSendAt.getUTCHours()).toBe(10);
  });

  it('is what the controller reads and saves', async () => {
    const controller = new LifeCheckInReminderController(service);
    await controller.get({ userId: 7 } as never);
    await controller.update({ userId: 7 } as never, { enabled: true, push: false, deliveryHour: 8 });
    expect(reminders.upsert).toHaveBeenCalledTimes(1);
  });
});

describe('LifeCheckInReminderPushChannel', () => {
  it('is ready only with notifications on, a configured server and a device, and sends the reminder there', async () => {
    const reminders = { findOne: jest.fn().mockResolvedValue({ push: true }) };
    const delivery = { isConfigured: jest.fn().mockReturnValue(true), sendToUser: jest.fn().mockResolvedValue(2) };
    const devices = { hasDevices: jest.fn().mockResolvedValue(true) };
    const channel = new LifeCheckInReminderPushChannel(reminders as never, delivery as never, devices as never);
    await expect(channel.isReady(7)).resolves.toBe(true);
    reminders.findOne.mockResolvedValueOnce({ push: false });
    await expect(channel.isReady(7)).resolves.toBe(false);
    delivery.isConfigured.mockReturnValueOnce(false);
    await expect(channel.isReady(7)).resolves.toBe(false);

    const due = { userId: 7, diaryId: null, timeZone: 'UTC', localDate: '2026-12-05' };
    await expect(channel.send({ due: 1 }, due, { language: 'en', quietMode: false, frontendUrl: links.frontendUrl })).resolves.toBe(true);
    expect(delivery.sendToUser).toHaveBeenCalledWith(7, expect.objectContaining({ url: CHECK_IN_PATH }), expect.objectContaining({ topic: 'life-check-in' }));
  });
});

describe('LifeCheckInReminderDeliveryService', () => {
  const secret = 's'.repeat(48);
  const now = new Date('2026-12-05T18:00:10Z');
  let manager: { query: jest.Mock };
  let checkIn: { dueCount: jest.Mock };
  let flags: { isEnabled: jest.Mock };
  let config: { getConfig: jest.Mock };
  let email: { isConfigured: jest.Mock; sendRenderedEmail: jest.Mock };
  let companion: { isReady: jest.Mock; send: jest.Mock };
  let service: LifeCheckInReminderDeliveryService;

  const row = { user_id: 7, enabled: true, delivery_hour: 19, time_zone: 'Europe/Paris', diary_id: null, last_sent_on: null, email: 'writer@example.com', email_verified: true };

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    let batches = [[row]];
    manager = { query: jest.fn(async (sql: string) => (sql.includes('SKIP LOCKED') ? batches.shift() ?? [] : [])) };
    const dataSource = { transaction: jest.fn(async (work: (value: typeof manager) => unknown) => work(manager)) };
    checkIn = { dueCount: jest.fn().mockResolvedValue(3) };
    flags = { isEnabled: jest.fn().mockResolvedValue(true) };
    config = { getConfig: jest.fn().mockResolvedValue({ lifeTracking: 'true', language: 'fr', quietMode: 'false' }) };
    email = { isConfigured: jest.fn().mockReturnValue(true), sendRenderedEmail: jest.fn() };
    companion = { isReady: jest.fn().mockResolvedValue(true), send: jest.fn().mockResolvedValue(true) };
    const nest = { get: jest.fn((key: string, fallback?: string) => (key === 'UNSUBSCRIBE_SECRET' ? secret : fallback)) };
    service = new LifeCheckInReminderDeliveryService(dataSource as never, checkIn as never, flags as never, config as never, email as never, nest as never, companion as never);
    batches = [[row]];
  });

  afterEach(() => jest.restoreAllMocks());

  it('emails and notifies the writer on a day something is due, with an unsubscribe link for the reminder', async () => {
    await expect(service.deliverDue(now)).resolves.toBe(1);
    expect(checkIn.dueCount).toHaveBeenCalledWith(7, '2026-12-05');
    const [address, rendered] = email.sendRenderedEmail.mock.calls[0];
    expect(address).toBe('writer@example.com');
    expect(rendered.text).toContain('3 valeurs restent à remplir.');
    const token = new URL(String(rendered.headers['List-Unsubscribe']).slice(1, -1)).searchParams.get('token')!;
    expect(verifyEmailUnsubscribeToken(token, secret)).toEqual({ kind: 'life-check-in', userId: 7 });
    expect(companion.send).toHaveBeenCalledWith({ due: 3 }, expect.objectContaining({ userId: 7 }), expect.objectContaining({ language: 'fr' }));
    expect(manager.query.mock.calls[0][0]).toContain('s.push AND EXISTS');
  });

  it('sends nothing when nothing is due, Life tracking is off for the writer, or the feature is off', async () => {
    checkIn.dueCount.mockResolvedValueOnce(0);
    await expect(service.deliverDue(now)).resolves.toBe(0);
    for (const turnOff of [() => config.getConfig.mockResolvedValueOnce({ lifeTracking: 'false' }), () => flags.isEnabled.mockResolvedValueOnce(false)]) {
      manager.query.mockImplementation(async (sql: string) => (sql.includes('SKIP LOCKED') && manager.query.mock.calls.length < 2 ? [row] : []));
      manager.query.mockClear();
      turnOff();
      await expect(service.deliverDue(now)).resolves.toBe(0);
    }
    expect(email.sendRenderedEmail).not.toHaveBeenCalled();
  });
});
