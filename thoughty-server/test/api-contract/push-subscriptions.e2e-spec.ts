import { createHash } from 'node:crypto';
import { WritingReminderDeliveryService } from '../../src/modules/writing-reminder-email/writing-reminder-delivery.service';
import { describeContract } from './contract-suite';
import { defaultDiaryId } from './contract-fixtures';

/** What the API handed the push services: the stubbed `web-push` posts nothing, and answers 410 for an endpoint in `mockGone`. */
const mockPushed: Array<{ endpoint: string; payload: string; options: { TTL: number; topic: string; vapidDetails: { publicKey: string } } }> = [];
const mockGone = new Set<string>();
jest.mock('web-push', () => ({
  sendNotification: async (target: { endpoint: string }, payload: string, options: never) => {
    if (mockGone.has(target.endpoint)) throw Object.assign(new Error('Gone'), { statusCode: 410 });
    mockPushed.push({ endpoint: target.endpoint, payload, options });
    return { statusCode: 201, body: '', headers: {} };
  },
}));

const VAPID_ENV = {
  WEB_PUSH_VAPID_PUBLIC_KEY: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
  WEB_PUSH_VAPID_PRIVATE_KEY: 'UUxI4O8-FbRouAevSmBQ6o18hgE4nSG3qwvJTfKc-ls',
  WEB_PUSH_SUBJECT: 'mailto:ops@contract.test',
};
const FIREFOX_LINUX = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';
const PHONE = 'https://fcm.googleapis.com/fcm/send/contract-phone:APA91bG';
const keys = { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' };

interface Devices {
  available: boolean;
  publicKey: string | null;
  devices: Array<{ id: number; browser: string | null; system: string | null; createdAt: string; endpointHash: string }>;
}

describeContract(
  'push-subscriptions',
  (context) => {
    const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
    const deliverTomorrow = (days = 1) =>
      context.api.app.get(WritingReminderDeliveryService).deliverDue(new Date(Date.now() + days * 24 * 3600 * 1000 + 3600 * 1000));

    it('gives the key a browser subscribes with, keeps this device by its browser and system, and refuses unknown push services', async () => {
      const { alice, bob } = context;
      const empty = await call('GET /api/push-subscriptions', { as: alice, status: 200 });
      expect(empty.body).toEqual({ available: true, publicKey: VAPID_ENV.WEB_PUSH_VAPID_PUBLIC_KEY, devices: [] });

      const added = await call('POST /api/push-subscriptions', {
        as: alice,
        json: { endpoint: PHONE, keys },
        headers: { 'User-Agent': FIREFOX_LINUX },
        status: 200,
      });
      const [device] = (added.body as Devices).devices;
      expect(device).toEqual({
        id: expect.any(Number),
        browser: 'Firefox',
        system: 'Linux',
        createdAt: expect.any(String),
        endpointHash: createHash('sha256').update(PHONE).digest('hex'),
      });
      expect(JSON.stringify(added.body)).not.toContain(keys.auth);

      await call('POST /api/push-subscriptions', {
        as: alice,
        json: { endpoint: 'https://push.example.com/send/abc', keys },
        status: 400,
        code: 'PUSH_SERVICE_UNSUPPORTED',
      });
      await call('POST /api/push-subscriptions', { as: alice, json: { endpoint: PHONE }, status: 400, code: 'VALIDATION_FAILED' });
      await call('DELETE /api/push-subscriptions/{id}', { as: bob, params: { id: device.id }, status: 404, code: 'PUSH_DEVICE_NOT_FOUND' });
      expect(((await call('GET /api/push-subscriptions', { as: bob, status: 200 })).body as Devices).devices).toEqual([]);
    });

    it('reminds the device on the writing reminder’s schedule with its email off, and lists it in the data download', async () => {
      const { alice } = context;
      const diaryId = await defaultDiaryId(context, alice);
      await call('PUT /api/writing-reminder-email', {
        as: alice,
        json: { enabled: false, deliveryHour: 20, timeZone: 'Europe/Paris', diaryId },
        status: 200,
      });

      await expect(deliverTomorrow()).resolves.toBe(1);

      expect(mockPushed).toHaveLength(1);
      expect(mockPushed[0].endpoint).toBe(PHONE);
      expect(JSON.parse(mockPushed[0].payload)).toEqual({
        title: 'Time to write',
        body: 'You haven’t written today yet. A few lines are enough.',
        url: `/journal?diary=${diaryId}`,
        tag: `writing-reminder-${diaryId}`,
      });
      expect(mockPushed[0].options).toMatchObject({ topic: 'writing-reminder', vapidDetails: { publicKey: VAPID_ENV.WEB_PUSH_VAPID_PUBLIC_KEY } });

      const download = await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ });
      expect((download.body as { writingReminderDevices: unknown }).writingReminderDevices).toEqual([
        { pushService: 'https://fcm.googleapis.com', browser: 'Firefox', system: 'Linux', createdAt: expect.any(String) },
      ]);
      expect(JSON.stringify(download.body)).not.toContain('contract-phone');
    });

    it('forgets a device its push service answers 410 for', async () => {
      const { alice } = context;
      mockGone.add(PHONE);

      await expect(deliverTomorrow(2)).resolves.toBe(0);

      expect(((await call('GET /api/push-subscriptions', { as: alice, status: 200 })).body as Devices).devices).toEqual([]);
    });

    it('turns the reminder off for a device by removing it', async () => {
      const { alice } = context;
      const added = await call('POST /api/push-subscriptions', { as: alice, json: { endpoint: `${PHONE}-2`, keys }, status: 200 });
      const [device] = (added.body as Devices).devices;

      const removed = await call('DELETE /api/push-subscriptions/{id}', { as: alice, params: { id: device.id }, status: 200 });
      expect((removed.body as Devices).devices).toEqual([]);
    });
  },
  { env: VAPID_ENV },
);
