import { FeedParticipationService } from './feed-participation.service';

describe('FeedParticipationService', () => {
  const setup = (updated = 3) => {
    const manager = {
      update: jest.fn().mockResolvedValue({}),
      query: jest.fn().mockImplementation(async (sql: string) => (sql.startsWith('UPDATE entries') ? [[], updated] : [[], 0])),
    };
    const userRepository = {
      findOne: jest.fn(),
      manager: { transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)) },
    };
    return { service: new FeedParticipationService(userRepository as never), userRepository, manager };
  };

  it('reads the switch, on unless the writer turned it off', async () => {
    const { service, userRepository } = setup();
    userRepository.findOne.mockResolvedValueOnce({ id: 1, publicFeed: false }).mockResolvedValueOnce(null);
    await expect(service.get(1)).resolves.toEqual({ enabled: false, madePrivate: 0 });
    await expect(service.get(1)).resolves.toEqual({ enabled: true, madePrivate: 0 });
    expect(userRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 }, select: { id: true, publicFeed: true } });
  });

  it('turned off, makes public entries, diaries and the default private in one transaction', async () => {
    const { service, manager } = setup();
    await expect(service.set(4, false)).resolves.toEqual({ enabled: false, madePrivate: 3 });
    expect(manager.update).toHaveBeenCalledWith(expect.anything(), { id: 4 }, { publicFeed: false });
    const statements = manager.query.mock.calls.map(([sql]) => sql as string);
    expect(statements[0]).toContain("UPDATE entries SET visibility = 'private' WHERE user_id = $1 AND visibility = 'public'");
    expect(statements[1]).toContain("UPDATE diaries SET visibility = 'private'");
    expect(statements[2]).toContain("key = 'defaultVisibility' AND value = 'public'");
    expect(manager.query.mock.calls.every(([, parameters]) => (parameters as number[])[0] === 4)).toBe(true);
  });

  it('turned on, makes nothing public again', async () => {
    const { service, manager } = setup();
    await expect(service.set(4, true)).resolves.toEqual({ enabled: true, madePrivate: 0 });
    expect(manager.query).not.toHaveBeenCalled();
  });

  it('counts nothing made private when the database reports no count', async () => {
    const { service, manager } = setup();
    manager.query.mockResolvedValue([]);
    await expect(service.set(4, false)).resolves.toEqual({ enabled: false, madePrivate: 0 });
  });
});
