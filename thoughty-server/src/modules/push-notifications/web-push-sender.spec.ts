import { pushFailureStatus, readVapidDetails, WebPushSender } from './web-push-sender';

const sendNotification = jest.fn();
jest.mock('web-push', () => ({ sendNotification: (...args: unknown[]) => sendNotification(...args) }));

const VAPID = {
  WEB_PUSH_VAPID_PUBLIC_KEY: ' BPublicKey ',
  WEB_PUSH_VAPID_PRIVATE_KEY: 'privateKey',
  WEB_PUSH_SUBJECT: 'mailto:ops@example.com',
};
const config = (values: Record<string, string | undefined>) => ({ get: jest.fn((name: string) => values[name]) });

describe('readVapidDetails', () => {
  it('reads the three settings, trimmed', () => {
    expect(readVapidDetails(config(VAPID))).toEqual({ publicKey: 'BPublicKey', privateKey: 'privateKey', subject: 'mailto:ops@example.com' });
  });

  it.each(['WEB_PUSH_VAPID_PUBLIC_KEY', 'WEB_PUSH_VAPID_PRIVATE_KEY', 'WEB_PUSH_SUBJECT'])('is off without %s', (name) => {
    expect(readVapidDetails(config({ ...VAPID, [name]: '  ' }))).toBeNull();
    expect(readVapidDetails(config({ ...VAPID, [name]: undefined }))).toBeNull();
  });
});

describe('pushFailureStatus', () => {
  it('reads the push service’s status, and none for a request that never reached it', () => {
    expect(pushFailureStatus(Object.assign(new Error('Gone'), { statusCode: 410 }))).toBe(410);
    expect(pushFailureStatus(new Error('ECONNRESET'))).toBeNull();
    expect(pushFailureStatus(null)).toBeNull();
  });
});

describe('WebPushSender', () => {
  const target = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'p', auth: 'a' } };

  beforeEach(() => sendNotification.mockReset().mockResolvedValue({ statusCode: 201 }));

  it('sends an encrypted, VAPID-signed message that waits on the push service until its time to live is over', async () => {
    const sender = new WebPushSender(config(VAPID) as never);

    await sender.send(target, '{"title":"Time to write"}', { ttl: 3600, topic: 'writing-reminder' });

    expect(sendNotification).toHaveBeenCalledWith(target, '{"title":"Time to write"}', {
      vapidDetails: { publicKey: 'BPublicKey', privateKey: 'privateKey', subject: 'mailto:ops@example.com' },
      TTL: 3600,
      topic: 'writing-reminder',
      urgency: 'normal',
      contentEncoding: 'aes128gcm',
      timeout: 10_000,
    });
  });

  it('passes the push service’s refusal on', async () => {
    sendNotification.mockRejectedValue(Object.assign(new Error('Gone'), { statusCode: 410 }));
    const sender = new WebPushSender(config(VAPID) as never);

    await expect(sender.send(target, '{}', { ttl: 60, topic: 't' })).rejects.toMatchObject({ statusCode: 410 });
  });

  it('never sends without VAPID keys', async () => {
    const sender = new WebPushSender(config({}) as never);

    expect(sender.vapid).toBeNull();
    await expect(sender.send(target, '{}', { ttl: 60, topic: 't' })).rejects.toThrow('Web push is not configured');
    expect(sendNotification).not.toHaveBeenCalled();
  });
});
