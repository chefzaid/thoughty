import { RESTRICTED_WRITERS_LIMIT, RestrictedWritersService } from './restricted-writers.service';

describe('RestrictedWritersService', () => {
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const now = new Date('2026-11-29T10:00:00Z');
  const future = new Date(Date.now() + 86_400_000);

  /** A data source whose transaction hands over a manager answering the writer's row with `writer`. */
  const withWriter = (writer: Record<string, unknown> | undefined) => {
    const manager = { query: jest.fn().mockResolvedValueOnce(writer ? [writer] : []).mockResolvedValue([]) };
    const dataSource = { transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)) };
    return { manager, service: new RestrictedWritersService(dataSource as never) };
  };

  it('lists the restricted writers with the decision behind each, or none logged', async () => {
    const dataSource = {
      query: jest.fn().mockResolvedValue([
        {
          id: '5', username: 'maya', sharing_suspended_until: future, sharing_banned_at: null, action: 'suspend',
          entry_id: '42', reason: 'violence', decided_at: now, entry_date: '2026-11-28', entry_title: 'Out loud',
        },
        {
          id: 6, username: 'lena', sharing_suspended_until: new Date('2026-01-01T00:00:00Z'), sharing_banned_at: now,
          action: 'ban', entry_id: null, reason: 'hate', decided_at: now, entry_date: null, entry_title: null,
        },
        {
          id: 7, username: 'ira', sharing_suspended_until: null, sharing_banned_at: now, action: null, entry_id: null,
          reason: null, decided_at: null, entry_date: null, entry_title: null,
        },
      ]),
    };

    const { writers } = await new RestrictedWritersService(dataSource as never).list();

    expect(dataSource.query).toHaveBeenCalledWith(expect.stringContaining('sharing_banned_at IS NOT NULL'), [
      RESTRICTED_WRITERS_LIMIT,
    ]);
    expect(writers).toEqual([
      {
        id: 5,
        username: 'maya',
        sharingSuspendedUntil: future.toISOString(),
        sharingBannedAt: null,
        restrictionCase: {
          action: 'suspend',
          entryId: 42,
          entryDate: '2026-11-28',
          entryTitle: 'Out loud',
          reason: 'violence',
          decidedAt: now.toISOString(),
        },
      },
      {
        id: 6,
        username: 'lena',
        // A suspension that ran out beside a ban is not shown as one
        sharingSuspendedUntil: null,
        sharingBannedAt: now.toISOString(),
        restrictionCase: expect.objectContaining({ action: 'ban', entryId: null }),
      },
      { id: 7, username: 'ira', sharingSuspendedUntil: null, sharingBannedAt: now.toISOString(), restrictionCase: null },
    ]);
  });

  it('clears the suspension and the ban, and logs the lift with the admin and the note in the same transaction', async () => {
    const { manager, service } = withWriter({ suspended: true, banned: true, now });

    await expect(service.lift(1, 5, { note: 'Appeal upheld' })).resolves.toEqual({
      writerId: 5,
      lifted: ['suspension', 'ban'],
      liftedAt: now.toISOString(),
    });
    expect(manager.query).toHaveBeenNthCalledWith(1, expect.stringContaining('FOR UPDATE'), [5]);
    expect(manager.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('SET sharing_suspended_until = NULL, sharing_banned_at = NULL'),
      [5],
    );
    expect(manager.query).toHaveBeenNthCalledWith(3, expect.stringContaining("'lift'"), [1, 5, 'Appeal upheld', now]);
  });

  it('says which one it lifted', async () => {
    await expect(withWriter({ suspended: false, banned: true, now }).service.lift(1, 5, { note: 'n' })).resolves.toEqual(
      expect.objectContaining({ lifted: ['ban'] }),
    );
    await expect(withWriter({ suspended: true, banned: false, now }).service.lift(1, 5, { note: 'n' })).resolves.toEqual(
      expect.objectContaining({ lifted: ['suspension'] }),
    );
  });

  it('answers 404 for no such writer and 409 for one who may share, changing and logging nothing', async () => {
    const missing = withWriter(undefined);
    await expect(missing.service.lift(1, 9, { note: 'n' })).rejects.toEqual(code('MODERATION_WRITER_NOT_FOUND'));
    expect(missing.manager.query).toHaveBeenCalledTimes(1);

    const free = withWriter({ suspended: false, banned: false, now });
    await expect(free.service.lift(1, 5, { note: 'n' })).rejects.toEqual(code('MODERATION_NOTHING_TO_LIFT'));
    expect(free.manager.query).toHaveBeenCalledTimes(1);
  });
});
