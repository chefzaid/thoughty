import { APP_LIMITS, APP_LIMIT_THROTTLE_KEY, ONE_HOUR_MS } from '@/common';
import { RATE_LIMITS } from '@/common';
import { REQUIRED_FEATURE_KEY } from '@/common/feature-flags/require-feature.decorator';
import { MessageRequestsController } from './message-requests.controller';

describe('MessageRequestsController', () => {
  const service = {
    list: jest.fn(),
    getSetting: jest.fn(),
    setSetting: jest.fn(),
    writeTo: jest.fn(),
    accept: jest.fn(),
    decline: jest.fn(),
  };
  const controller = new MessageRequestsController(service as never);
  const user = { userId: 4 } as never;

  afterEach(() => jest.clearAllMocks());

  it('passes the authenticated writer, the ids and the message to the service', async () => {
    service.list.mockResolvedValue({ conversations: [] });
    service.getSetting.mockResolvedValue({ enabled: false });
    service.setSetting.mockResolvedValue({ enabled: true });
    service.writeTo.mockResolvedValue({ id: 7 });
    service.accept.mockResolvedValue({ id: 7 });
    service.decline.mockResolvedValue({ conversations: [] });

    await expect(controller.list(user)).resolves.toEqual({ conversations: [] });
    await expect(controller.getSetting(user)).resolves.toEqual({ enabled: false });
    await expect(controller.setSetting(user, { enabled: true })).resolves.toEqual({ enabled: true });
    await expect(controller.writeTo(user, 2, { body: 'Hello', entryId: 42 })).resolves.toEqual({ id: 7 });
    await expect(controller.accept(user, 7)).resolves.toEqual({ id: 7 });
    await expect(controller.decline(user, 7)).resolves.toEqual({ conversations: [] });

    expect(service.list).toHaveBeenCalledWith(4);
    expect(service.getSetting).toHaveBeenCalledWith(4);
    expect(service.setSetting).toHaveBeenCalledWith(4, true);
    expect(service.writeTo).toHaveBeenCalledWith(4, 2, 'Hello', 42);
    expect(service.accept).toHaveBeenCalledWith(4, 7);
    expect(service.decline).toHaveBeenCalledWith(4, 7);
  });

  it('closes with public sharing, and limits requests more strictly than messages', () => {
    expect(Reflect.getMetadata(REQUIRED_FEATURE_KEY, MessageRequestsController)).toBe('publicSharing');
    expect(APP_LIMITS.messageRequestsPerHour.default).toBeLessThan(RATE_LIMITS.messageWrite.limit);
    expect(ONE_HOUR_MS).toBeGreaterThan(RATE_LIMITS.messageWrite.ttl);
    // The hourly limit an admin may change (Admin › Limits), its default until then
    expect(Reflect.getMetadata('THROTTLER:LIMITdefault', controller.writeTo)).toBe(APP_LIMITS.messageRequestsPerHour.default);
    expect(Reflect.getMetadata('THROTTLER:TTLdefault', controller.writeTo)).toBe(ONE_HOUR_MS);
    expect(Reflect.getMetadata(APP_LIMIT_THROTTLE_KEY, controller.writeTo)).toBe('messageRequestsPerHour');
    for (const handler of [controller.list, controller.getSetting]) {
      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', handler)).toBe(RATE_LIMITS.messagesRead.limit);
    }
    for (const handler of [controller.setSetting, controller.accept, controller.decline]) {
      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', handler)).toBe(RATE_LIMITS.socialWrite.limit);
    }
  });
});
