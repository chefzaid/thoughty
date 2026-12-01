import { collectPushDevicesForDownload } from './push-download';
import { PushDevicesController } from './push-devices.controller';

describe('PushDevicesController', () => {
  it('passes every call on for the signed-in writer', async () => {
    const devices = { list: jest.fn().mockResolvedValue('list'), add: jest.fn().mockResolvedValue('added'), remove: jest.fn().mockResolvedValue('removed') };
    const controller = new PushDevicesController(devices as never);
    const user = { userId: 7, email: 'writer@example.com', username: 'writer' };
    const dto = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'p', auth: 'a' } };

    await expect(controller.list(user)).resolves.toBe('list');
    await expect(controller.add(user, dto)).resolves.toBe('added');
    await expect(controller.remove(user, 2)).resolves.toBe('removed');
    expect(devices.list).toHaveBeenCalledWith(7);
    expect(devices.add).toHaveBeenCalledWith(7, dto);
    expect(devices.remove).toHaveBeenCalledWith(7, 2);
  });
});

describe('collectPushDevicesForDownload', () => {
  it('gives each device’s push service, browser, system and day added, never its endpoint or keys', async () => {
    const createdAt = new Date('2026-12-01T18:04:00Z');
    const runner = {
      query: jest.fn().mockResolvedValue([{ endpoint: 'https://web.push.apple.com/QGd8xRZ5', browser: 'Safari', system: 'iOS', createdAt }]),
    };

    await expect(collectPushDevicesForDownload(runner, 3)).resolves.toEqual([
      { pushService: 'https://web.push.apple.com', browser: 'Safari', system: 'iOS', createdAt },
    ]);
    const [sql, params] = runner.query.mock.calls[0];
    expect(sql).not.toMatch(/p256dh|auth/);
    expect(params).toEqual([3]);
  });
});
