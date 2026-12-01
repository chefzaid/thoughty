import { RATE_LIMITS } from '@/common';
import { SharedAiChatSocialController, SharedAiChatsController } from './shared-ai-chats.controller';

const limitOf = (handler: Function) => Reflect.getMetadata('THROTTLER:LIMITdefault', handler) as number | undefined;

describe('Shared AI chat controllers', () => {
  const user = { userId: 4 } as never;

  it('lets the writer read, share and unshare with their own account', async () => {
    const service = { state: jest.fn(), share: jest.fn(), unshare: jest.fn() };
    const controller = new SharedAiChatsController(service as never);

    await controller.state(user, 42);
    await controller.share(user, 42);
    await controller.unshare(user, 42);

    expect(service.state).toHaveBeenCalledWith(4, 42);
    expect(service.share).toHaveBeenCalledWith(4, 42);
    expect(service.unshare).toHaveBeenCalledWith(4, 42);
    expect(limitOf(SharedAiChatsController.prototype.share)).toBe(RATE_LIMITS.socialWrite.limit);
    expect(limitOf(SharedAiChatsController.prototype.unshare)).toBe(RATE_LIMITS.socialWrite.limit);
  });

  it('lets a reader read, like and comment as themselves', async () => {
    const service = { read: jest.fn(), setLike: jest.fn(), comment: jest.fn(), removeComment: jest.fn() };
    const controller = new SharedAiChatSocialController(service as never);

    await controller.read(user, 42);
    await controller.like(user, 42);
    await controller.unlike(user, 42);
    await controller.comment(user, 42, { content: 'Hi' });
    await controller.removeComment(user, 42, 9);

    expect(service.read).toHaveBeenCalledWith(4, 42);
    expect(service.setLike.mock.calls).toEqual([
      [4, 42, true],
      [4, 42, false],
    ]);
    expect(service.comment).toHaveBeenCalledWith(4, 42, 'Hi');
    expect(service.removeComment).toHaveBeenCalledWith(4, 42, 9);
    for (const handler of ['like', 'unlike', 'comment', 'removeComment'] as const) {
      expect(limitOf(SharedAiChatSocialController.prototype[handler])).toBe(RATE_LIMITS.socialWrite.limit);
    }
  });
});
