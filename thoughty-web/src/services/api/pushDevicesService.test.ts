import { describe, expect, it, vi } from 'vitest';

import { createPushDevicesService } from './pushDevicesService';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('push devices service', () => {
  it('lists, adds and removes the writer’s devices, with its own failure keys', async () => {
    const devices = { available: true, publicKey: 'BPublic', devices: [] };
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(json(devices)));
    const service = createPushDevicesService(authFetch);
    const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'p', auth: 'a' } };

    await expect(service.list()).resolves.toEqual({ data: devices, error: null });
    await expect(service.add(subscription)).resolves.toEqual({ data: devices, error: null });
    await expect(service.remove(3)).resolves.toEqual({ data: devices, error: null });
    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/push-subscriptions', undefined, undefined],
      ['/api/push-subscriptions', 'POST', JSON.stringify(subscription)],
      ['/api/push-subscriptions/3', 'DELETE', undefined],
    ]);

    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const offline = createPushDevicesService(vi.fn().mockRejectedValue(new Error('offline')));
    await expect(offline.list()).resolves.toEqual({ data: null, error: 'writingReminderPushLoadFailed' });
    await expect(offline.add(subscription)).resolves.toEqual({ data: null, error: 'writingReminderPushFailed' });
    await expect(offline.remove(3)).resolves.toEqual({ data: null, error: 'writingReminderPushRemoveFailed' });
  });

  it('passes the API’s coded reason on', async () => {
    const service = createPushDevicesService(vi.fn().mockResolvedValue(json({ statusCode: 503, code: 'PUSH_NOT_CONFIGURED', message: 'x' }, 503)));

    await expect(service.add({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'p', auth: 'a' } })).resolves.toEqual({
      data: null,
      error: 'apiError_PUSH_NOT_CONFIGURED',
    });
  });
});
