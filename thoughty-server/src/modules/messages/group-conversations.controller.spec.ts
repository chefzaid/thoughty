import { RATE_LIMITS } from '@/common';
import { REQUIRED_FEATURE_KEY } from '@/common/feature-flags/require-feature.decorator';
import { GroupConversationsController } from './group-conversations.controller';

describe('GroupConversationsController', () => {
  const service = {
    create: jest.fn(),
    rename: jest.fn(),
    addMember: jest.fn(),
    leave: jest.fn(),
  };
  const controller = new GroupConversationsController(service as never);
  const user = { userId: 4 } as never;

  afterEach(() => jest.clearAllMocks());

  it('passes the authenticated writer, the ids and the group to the service', async () => {
    service.create.mockResolvedValue({ id: 12 });
    service.rename.mockResolvedValue({ id: 12 });
    service.addMember.mockResolvedValue({ id: 12 });
    service.leave.mockResolvedValue({ unreadCount: 0 });
    const dto = { memberIds: [2, 5], name: 'Walkers', body: 'Hello all' };

    await expect(controller.create(user, dto)).resolves.toEqual({ id: 12 });
    await expect(controller.rename(user, 12, { name: null })).resolves.toEqual({ id: 12 });
    await expect(controller.addMember(user, 12, 6)).resolves.toEqual({ id: 12 });
    await expect(controller.leave(user, 12)).resolves.toEqual({ unreadCount: 0 });

    expect(service.create).toHaveBeenCalledWith(4, dto);
    expect(service.rename).toHaveBeenCalledWith(4, 12, null);
    expect(service.addMember).toHaveBeenCalledWith(4, 12, 6);
    expect(service.leave).toHaveBeenCalledWith(4, 12);
  });

  it('closes with public sharing and reuses the message and social write limits', () => {
    expect(Reflect.getMetadata(REQUIRED_FEATURE_KEY, GroupConversationsController)).toBe(
      'publicSharing',
    );
    expect(Reflect.getMetadata('THROTTLER:LIMITdefault', controller.create)).toBe(
      RATE_LIMITS.messageWrite.limit,
    );
    for (const handler of [controller.rename, controller.addMember, controller.leave]) {
      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', handler)).toBe(
        RATE_LIMITS.socialWrite.limit,
      );
    }
  });
});
