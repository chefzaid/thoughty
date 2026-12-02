import { FeedParticipationController } from './feed-participation.controller';

describe('FeedParticipationController', () => {
  const service = { get: jest.fn(), set: jest.fn() };
  const controller = new FeedParticipationController(service as never);
  const user = { userId: 9 } as never;

  it('reads and saves the switch for the signed-in writer', async () => {
    service.get.mockResolvedValue({ enabled: true, madePrivate: 0 });
    service.set.mockResolvedValue({ enabled: false, madePrivate: 2 });
    await expect(controller.get(user)).resolves.toEqual({ enabled: true, madePrivate: 0 });
    await expect(controller.set(user, { enabled: false })).resolves.toEqual({ enabled: false, madePrivate: 2 });
    expect(service.get).toHaveBeenCalledWith(9);
    expect(service.set).toHaveBeenCalledWith(9, false);
  });
});
