import { DiaryInvitesController } from './diary-invites.controller';
import { DiaryMembersController } from './diary-members.controller';

describe('shared diaries controllers', () => {
  const user = { userId: 3 } as never;

  it('hand each members route the reader and the diary', async () => {
    const members = {
      sharedWithMe: jest.fn().mockResolvedValue([]),
      list: jest.fn().mockResolvedValue({ members: [] }),
      invite: jest.fn().mockResolvedValue({ members: [] }),
      remove: jest.fn().mockResolvedValue({ members: [] }),
      leave: jest.fn().mockResolvedValue({ success: true }),
    };
    const controller = new DiaryMembersController(members as never);

    await controller.sharedWithMe(user);
    await controller.list(user, 7);
    await controller.invite(user, 7, 4);
    await controller.remove(user, 7, 4);
    await expect(controller.leave(user, 7)).resolves.toEqual({ success: true });

    expect(members.sharedWithMe).toHaveBeenCalledWith(3);
    expect(members.list).toHaveBeenCalledWith(3, 7);
    expect(members.invite).toHaveBeenCalledWith(3, 7, 4);
    expect(members.remove).toHaveBeenCalledWith(3, 7, 4);
    expect(members.leave).toHaveBeenCalledWith(3, 7);
  });

  it('hand each invites route the reader and the diary', async () => {
    const invites = {
      list: jest.fn().mockResolvedValue({ invites: [] }),
      accept: jest.fn().mockResolvedValue({ id: 7 }),
      decline: jest.fn().mockResolvedValue({ success: true }),
    };
    const controller = new DiaryInvitesController(invites as never);

    await controller.list(user);
    await expect(controller.accept(user, 7)).resolves.toEqual({ id: 7 });
    await controller.decline(user, 7);

    expect(invites.list).toHaveBeenCalledWith(3);
    expect(invites.accept).toHaveBeenCalledWith(3, 7);
    expect(invites.decline).toHaveBeenCalledWith(3, 7);
  });
});
