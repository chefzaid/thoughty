import { AI_DISABLED_WRITERS_LIMIT } from './dto';
import { AdminAiAccessService } from './admin-ai-access.service';

describe('AdminAiAccessService', () => {
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const now = new Date('2026-11-30T09:00:00Z');

  /** A data source whose transaction hands over a manager answering the writer's row with `writer`. */
  const withWriter = (writer: Record<string, unknown> | undefined) => {
    const manager = { query: jest.fn().mockResolvedValueOnce(writer ? [writer] : []).mockResolvedValue([]) };
    const dataSource = { transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)) };
    return { manager, service: new AdminAiAccessService(dataSource as never) };
  };

  it('lists the writers with AI off, with the latest note and who wrote it', async () => {
    const dataSource = {
      query: jest.fn().mockResolvedValue([
        { id: '7', username: 'maya', ai_disabled_at: now.toISOString(), note: 'Script', disabled_by: 'owner' },
        { id: 8, username: 'lena', ai_disabled_at: now.toISOString(), note: null, disabled_by: null },
      ]),
    };

    await expect(new AdminAiAccessService(dataSource as never).listDisabled()).resolves.toEqual({
      writers: [
        { id: 7, username: 'maya', aiDisabledAt: now.toISOString(), note: 'Script', disabledBy: 'owner' },
        { id: 8, username: 'lena', aiDisabledAt: now.toISOString(), note: null, disabledBy: null },
      ],
    });
    expect(dataSource.query).toHaveBeenCalledWith(expect.stringContaining("a.action = 'ai_disable'"), [
      'aiAccessDisabledAt',
      AI_DISABLED_WRITERS_LIMIT,
    ]);
  });

  it('finds a writer by id or by username, and answers 404 for none', async () => {
    const dataSource = {
      query: jest
        .fn()
        .mockResolvedValueOnce([{ id: 7, username: 'maya', ai_disabled_at: null }])
        .mockResolvedValueOnce([{ id: 7, username: 'maya', ai_disabled_at: null }])
        .mockResolvedValueOnce([]),
    };
    const service = new AdminAiAccessService(dataSource as never);

    await expect(service.lookup('7')).resolves.toEqual({ id: 7, username: 'maya', aiDisabledAt: null });
    expect(dataSource.query.mock.calls[0][1]).toEqual([7, '7', 'aiAccessDisabledAt']);
    await service.lookup('Maya');
    expect(dataSource.query.mock.calls[1][1]).toEqual([null, 'Maya', 'aiAccessDisabledAt']);
    await expect(service.lookup('nobody')).rejects.toEqual(code('ADMIN_WRITER_NOT_FOUND'));
  });

  it('turns AI off with the setting, the log row and the writer’s bell in one transaction', async () => {
    const { service, manager } = withWriter({ username: 'maya', disabled: false, now });

    await expect(service.set(1, 7, { enabled: false, note: 'Script' })).resolves.toEqual({
      writerId: 7,
      username: 'maya',
      enabled: false,
      changedAt: now.toISOString(),
    });

    expect(manager.query.mock.calls[0][0]).toContain('FOR UPDATE OF u');
    expect(manager.query.mock.calls[1]).toEqual([expect.stringContaining('INSERT INTO settings'), [7, 'aiAccessDisabledAt', now.toISOString()]]);
    expect(manager.query.mock.calls[2]).toEqual([expect.stringContaining('INSERT INTO admin_actions'), [1, 'ai_disable', 7, 'Script', now]]);
    expect(manager.query.mock.calls[3]).toEqual(['SELECT pg_notify($1, payload) FROM unnest($2::text[]) AS payload', [
      'thoughty_realtime',
      [JSON.stringify({ type: 'activity', userId: 7 })],
    ]]);
  });

  it('turns AI back on, and refuses no such writer or one already so', async () => {
    const back = withWriter({ username: 'maya', disabled: true, now });
    await back.service.set(1, 7, { enabled: true, note: 'Appeal upheld' });
    expect(back.manager.query.mock.calls[1]).toEqual([expect.stringContaining('DELETE FROM settings'), [7, 'aiAccessDisabledAt']]);
    expect(back.manager.query.mock.calls[2][1]).toEqual([1, 'ai_enable', 7, 'Appeal upheld', now]);

    await expect(withWriter(undefined).service.set(1, 7, { enabled: false, note: 'n' })).rejects.toEqual(
      code('ADMIN_WRITER_NOT_FOUND'),
    );
    const already = withWriter({ username: 'maya', disabled: true, now });
    await expect(already.service.set(1, 7, { enabled: false, note: 'n' })).rejects.toEqual(code('ADMIN_AI_ACCESS_UNCHANGED'));
    expect(already.manager.query).toHaveBeenCalledTimes(1);
  });
});
