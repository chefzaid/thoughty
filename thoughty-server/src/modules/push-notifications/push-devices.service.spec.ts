import { BadRequestException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { runWithClientSoftware } from '@/modules/auth/account-activity/client-software';
import { hashEndpoint } from './push-endpoint';
import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { PushDevicesService } from './push-devices.service';

const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/c1KrmpTuRm0:APA91bG';
const subscription = (endpoint = ENDPOINT) => ({ endpoint, keys: { p256dh: 'BNcRdreALRFX', auth: 'tBHItJI5svbpez7KI4CCXg' } });
const vapid = { publicKey: 'BPublic', privateKey: 'private', subject: 'mailto:ops@example.com' };

describe('PushDevicesService', () => {
  let repository: Record<string, jest.Mock>;
  let sender: { vapid: typeof vapid | null };
  let service: PushDevicesService;
  const createdAt = new Date('2026-12-01T18:04:00Z');

  beforeEach(() => {
    repository = {
      find: jest.fn().mockResolvedValue([{ id: 2, endpoint: ENDPOINT, browser: 'Chrome', system: 'Android', createdAt }]),
      findOne: jest.fn().mockResolvedValue(null),
      count: jest.fn().mockResolvedValue(0),
      exists: jest.fn().mockResolvedValue(true),
      query: jest.fn().mockResolvedValue([]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    sender = { vapid };
    service = new PushDevicesService(repository as never, sender as never, appSettingsWith());
  });

  it('lists the writer’s devices oldest first, with the key to subscribe with and never their address', async () => {
    await expect(service.list(3)).resolves.toEqual({
      available: true,
      publicKey: 'BPublic',
      devices: [{ id: 2, browser: 'Chrome', system: 'Android', createdAt: '2026-12-01T18:04:00.000Z', endpointHash: hashEndpoint(ENDPOINT) }],
    });
    expect(repository.find).toHaveBeenCalledWith({ where: { userId: 3 }, order: { createdAt: 'ASC', id: 'ASC' } });
  });

  it('says devices are unavailable without VAPID keys, and still lists them so they can be removed', async () => {
    sender.vapid = null;

    await expect(service.list(3)).resolves.toMatchObject({ available: false, publicKey: null, devices: [expect.objectContaining({ id: 2 })] });
  });

  it('keeps the subscription with the request’s browser and system names, the same writer keeping the day it was added', async () => {
    await runWithClientSoftware({ browser: 'Firefox', system: 'Linux' }, () => service.add(3, subscription()));

    const [sql, params] = repository.query.mock.calls[0];
    expect(sql).toContain('ON CONFLICT (endpoint) DO UPDATE');
    expect(sql).toContain('WHEN push_subscriptions.user_id = EXCLUDED.user_id');
    expect(params).toEqual([3, ENDPOINT, 'BNcRdreALRFX', 'tBHItJI5svbpez7KI4CCXg', 'Firefox', 'Linux']);
    expect(repository.find).toHaveBeenCalled();
  });

  it('refuses a push service it does not know, and any device without VAPID keys', async () => {
    await expectApiError(service.add(3, subscription('https://example.com/push/abc')), BadRequestException, 'PUSH_SERVICE_UNSUPPORTED');
    sender.vapid = null;
    await expectApiError(service.add(3, subscription()), ServiceUnavailableException, 'PUSH_NOT_CONFIGURED');
    expect(repository.query).not.toHaveBeenCalled();
  });

  it('refuses a new device past the limit, but takes one the writer already has', async () => {
    repository.count.mockResolvedValue(10);
    await expectApiError(service.add(3, subscription()), BadRequestException, 'PUSH_DEVICE_LIMIT_REACHED');
    expect(repository.count).toHaveBeenCalledWith({ where: { userId: 3 } });

    repository.findOne.mockResolvedValue({ id: 2, userId: 3 });
    await service.add(3, subscription());
    expect(repository.query).toHaveBeenCalledTimes(1);

    // Another writer's device moving to this one counts as new
    repository.findOne.mockResolvedValue({ id: 2, userId: 4 });
    await expectApiError(service.add(3, subscription()), BadRequestException, 'PUSH_DEVICE_LIMIT_REACHED');
  });

  it('holds new devices to the limit in effect, keeping the devices already over a lowered one', async () => {
    service = new PushDevicesService(repository as never, sender as never, appSettingsWith({ limits: { pushDevices: 2 } }));
    repository.count.mockResolvedValue(2);
    await expectApiError(service.add(3, subscription()), BadRequestException, 'PUSH_DEVICE_LIMIT_REACHED');

    // A device already there is turned on again without counting, even with five over a limit of two
    repository.count.mockResolvedValue(5);
    repository.findOne.mockResolvedValue({ id: 2, userId: 3 });
    await service.add(3, subscription());
    expect(repository.query).toHaveBeenCalledTimes(1);
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('removes only the writer’s own device', async () => {
    await expect(service.remove(3, 2)).resolves.toMatchObject({ devices: expect.any(Array) });
    expect(repository.delete).toHaveBeenCalledWith({ id: 2, userId: 3 });

    repository.delete.mockResolvedValue({ affected: 0 });
    await expectApiError(service.remove(3, 9), NotFoundException, 'PUSH_DEVICE_NOT_FOUND');
  });

  it('tells whether the writer has a device', async () => {
    await expect(service.hasDevices(3)).resolves.toBe(true);
    expect(repository.exists).toHaveBeenCalledWith({ where: { userId: 3 } });
  });
});
