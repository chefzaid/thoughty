import { Logger } from '@nestjs/common';
import { PushDeliveryService } from './push-delivery.service';

const notification = { title: 'Time to write', body: 'A few lines are enough.', url: '/journal', tag: 'writing-reminder-all' };
const options = { ttl: 3600, topic: 'writing-reminder' };
const device = (id: number) => ({ id, userId: 3, endpoint: `https://fcm.googleapis.com/fcm/send/${id}`, p256dh: `p${id}`, auth: `a${id}` });
const failure = (statusCode?: number) => Object.assign(new Error('refused'), statusCode === undefined ? {} : { statusCode });

describe('PushDeliveryService', () => {
  let repository: { find: jest.Mock; delete: jest.Mock };
  let sender: { vapid: object | null; send: jest.Mock };
  let service: PushDeliveryService;

  beforeEach(() => {
    repository = { find: jest.fn().mockResolvedValue([device(1), device(2)]), delete: jest.fn().mockResolvedValue({ affected: 1 }) };
    sender = { vapid: { publicKey: 'k' }, send: jest.fn().mockResolvedValue(undefined) };
    service = new PushDeliveryService(repository as never, sender as never);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('sends the notification to each of the writer’s devices with its own keys', async () => {
    await expect(service.sendToUser(3, notification, options)).resolves.toBe(2);

    expect(repository.find).toHaveBeenCalledWith({ where: { userId: 3 }, order: { id: 'ASC' } });
    expect(sender.send).toHaveBeenCalledWith(
      { endpoint: 'https://fcm.googleapis.com/fcm/send/1', keys: { p256dh: 'p1', auth: 'a1' } },
      JSON.stringify(notification),
      options,
    );
    expect(sender.send).toHaveBeenCalledTimes(2);
  });

  it.each([404, 410])('removes a device its push service answers %i for, and still reaches the others', async (status) => {
    sender.send.mockImplementation(async (target: { endpoint: string }) => {
      if (target.endpoint.endsWith('/1')) throw failure(status);
    });

    await expect(service.sendToUser(3, notification, options)).resolves.toBe(1);

    expect(repository.delete).toHaveBeenCalledWith({ id: 1 });
  });

  it('keeps a device on any other failure, logging the writer and the status but never the endpoint', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn');
    sender.send.mockRejectedValueOnce(failure(429)).mockRejectedValueOnce(failure());

    await expect(service.sendToUser(3, notification, options)).resolves.toBe(0);

    expect(repository.delete).not.toHaveBeenCalled();
    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      'Push to a device of user 3 failed: 429',
      'Push to a device of user 3 failed: Error',
    ]);
  });

  it('sends nothing without VAPID keys', async () => {
    sender.vapid = null;

    expect(service.isConfigured()).toBe(false);
    await expect(service.sendToUser(3, notification, options)).resolves.toBe(0);
    expect(repository.find).not.toHaveBeenCalled();
  });
});
