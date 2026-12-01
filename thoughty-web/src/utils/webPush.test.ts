import { afterEach, describe, expect, it, vi } from 'vitest';

import { base64UrlToBytes, hashEndpoint, pushRegistration, subscribeThisDevice, subscriptionPayload } from './webPush';

const KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

function fakeSubscription(endpoint: string, applicationServerKey: ArrayBuffer | null) {
  return {
    endpoint,
    options: { applicationServerKey },
    unsubscribe: vi.fn().mockResolvedValue(true),
    toJSON: () => ({ endpoint, keys: { p256dh: 'p256', auth: 'secret' } }),
  };
}

function fakeRegistration(existing: ReturnType<typeof fakeSubscription> | null) {
  const created = fakeSubscription('https://fcm.googleapis.com/fcm/send/new', base64UrlToBytes(KEY).buffer);
  return {
    created,
    registration: {
      pushManager: { getSubscription: vi.fn().mockResolvedValue(existing), subscribe: vi.fn().mockResolvedValue(created) },
    } as unknown as ServiceWorkerRegistration & { pushManager: { subscribe: ReturnType<typeof vi.fn> } },
  };
}

describe('pushRegistration', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('gives the worker registration when the browser has notifications and the Push API', async () => {
    const registration = { pushManager: {} };
    vi.stubGlobal('Notification', function Notification() {});
    vi.stubGlobal('PushManager', function PushManager() {});
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockResolvedValue(registration) } });

    await expect(pushRegistration()).resolves.toBe(registration);
  });

  it('gives none without a worker (the dev server registers none), notifications, the Push API, or when the lookup fails', async () => {
    vi.stubGlobal('Notification', function Notification() {});
    vi.stubGlobal('PushManager', function PushManager() {});
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockResolvedValue(undefined) } });
    await expect(pushRegistration()).resolves.toBeNull();

    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockRejectedValue(new Error('insecure')) } });
    await expect(pushRegistration()).resolves.toBeNull();

    vi.stubGlobal('navigator', {});
    await expect(pushRegistration()).resolves.toBeNull();

    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockResolvedValue({ pushManager: {} }) } });
    vi.stubGlobal('PushManager', undefined);
    Reflect.deleteProperty(globalThis, 'PushManager');
    await expect(pushRegistration()).resolves.toBeNull();
  });
});

describe('subscribeThisDevice', () => {
  it('subscribes for visible notifications with the server’s key', async () => {
    const { registration, created } = fakeRegistration(null);

    await expect(subscribeThisDevice(registration, KEY)).resolves.toBe(created);
    const [options] = registration.pushManager.subscribe.mock.calls[0] as [{ userVisibleOnly: boolean; applicationServerKey: Uint8Array }];
    expect(options.userVisibleOnly).toBe(true);
    expect(Array.from(options.applicationServerKey)).toEqual(Array.from(base64UrlToBytes(KEY)));
  });

  it('keeps a subscription made for the same key, and replaces one made for another', async () => {
    const same = fakeSubscription('https://fcm.googleapis.com/fcm/send/old', base64UrlToBytes(KEY).buffer);
    const first = fakeRegistration(same);
    await expect(subscribeThisDevice(first.registration, KEY)).resolves.toBe(same);
    expect(first.registration.pushManager.subscribe).not.toHaveBeenCalled();

    const other = fakeSubscription('https://fcm.googleapis.com/fcm/send/old', new Uint8Array(65).buffer);
    const second = fakeRegistration(other);
    await expect(subscribeThisDevice(second.registration, KEY)).resolves.toBe(second.created);
    expect(other.unsubscribe).toHaveBeenCalled();
  });
});

describe('the subscription’s payload, key and hash', () => {
  it('turns base64url into the key’s 65 bytes', () => {
    const bytes = base64UrlToBytes(KEY);
    expect(bytes).toHaveLength(65);
    expect(bytes[0]).toBe(4);
  });

  it('keeps the endpoint and keys, and none for an incomplete subscription', () => {
    expect(subscriptionPayload(fakeSubscription('https://fcm.googleapis.com/x', null) as unknown as PushSubscription)).toEqual({
      endpoint: 'https://fcm.googleapis.com/x',
      keys: { p256dh: 'p256', auth: 'secret' },
    });
    expect(subscriptionPayload({ toJSON: () => ({ endpoint: 'https://x' }) } as unknown as PushSubscription)).toBeNull();
  });

  it('hashes an endpoint as the API does (SHA-256, hex)', async () => {
    await expect(hashEndpoint('abc')).resolves.toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});
