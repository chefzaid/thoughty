import { READER_LIST_NAME_UNIQUE_INDEX } from '@/database/entities';
import { ReaderListsService } from './reader-lists.service';
import { APPROVED_FOLLOWERS_SQL, READER_LISTS_SQL, REPLACE_LIST_MEMBERS_SQL } from './audiences.sql';

const code = (value: string) => expect.objectContaining({ response: expect.objectContaining({ code: value }) });

const row = (overrides: Record<string, unknown> = {}) => ({
  id: '3',
  name: 'Family',
  created_at: new Date('2026-11-29T08:00:00Z'),
  members: [{ id: '2', username: 'bob', avatarUrl: null }],
  entry_count: '1',
  ...overrides,
});

describe('ReaderListsService', () => {
  const manager = { query: jest.fn() };
  const dataSource = {
    query: jest.fn(),
    transaction: jest.fn(async (work: (runner: typeof manager) => Promise<unknown>) => work(manager)),
  };
  const service = new ReaderListsService(dataSource as never);

  beforeEach(() => {
    jest.clearAllMocks();
    manager.query.mockReset();
    dataSource.query.mockReset();
  });

  it('lists the writer’s lists by name with their members and the entries using them', async () => {
    dataSource.query.mockResolvedValue([row()]);
    await expect(service.list(1)).resolves.toEqual({
      lists: [
        {
          id: 3,
          name: 'Family',
          members: [{ id: 2, username: 'bob', avatarUrl: null }],
          entryCount: 1,
          createdAt: '2026-11-29T08:00:00.000Z',
        },
      ],
    });
    expect(dataSource.query).toHaveBeenCalledWith(READER_LISTS_SQL, [1, null]);
  });

  it('makes a list of approved followers under the limit, its members each once', async () => {
    dataSource.query.mockResolvedValueOnce([{ id: 2 }]).mockResolvedValueOnce([row()]);
    manager.query
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: 0 }])
      .mockResolvedValueOnce([{ id: 3 }])
      .mockResolvedValueOnce([]);

    await expect(service.create(1, { name: 'Family', memberIds: [2, 2] })).resolves.toEqual(
      expect.objectContaining({ id: 3, name: 'Family' }),
    );
    expect(dataSource.query).toHaveBeenNthCalledWith(1, APPROVED_FOLLOWERS_SQL, [1, [2]]);
    expect(manager.query.mock.calls[0][0]).toContain('FOR UPDATE');
    expect(manager.query).toHaveBeenLastCalledWith(REPLACE_LIST_MEMBERS_SQL, [3, [2]]);
  });

  it('refuses a writer who is not an approved follower, a 51st list and a name already taken', async () => {
    dataSource.query.mockResolvedValueOnce([]);
    await expect(service.create(1, { name: 'Family', memberIds: [9] })).rejects.toEqual(code('AUDIENCE_NOT_FOLLOWER'));
    expect(dataSource.transaction).not.toHaveBeenCalled();

    manager.query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ count: 50 }]);
    await expect(service.create(1, { name: 'More', memberIds: [] })).rejects.toEqual(code('READER_LIST_LIMIT_REACHED'));

    manager.query
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: 1 }])
      .mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: '23505', constraint: READER_LIST_NAME_UNIQUE_INDEX }));
    await expect(service.create(1, { name: 'family', memberIds: [] })).rejects.toEqual(code('READER_LIST_NAME_TAKEN'));

    manager.query.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('database down'));
    await expect(service.create(1, { name: 'Other', memberIds: [] })).rejects.toThrow('database down');
  });

  it('renames a list and sets its members, only the writer’s own', async () => {
    dataSource.query.mockResolvedValueOnce([{ id: 2 }]).mockResolvedValueOnce([row({ name: 'Close family' })]);
    manager.query.mockResolvedValue([{ id: 3 }]);
    await expect(service.update(1, 3, { name: 'Close family', memberIds: [2] })).resolves.toEqual(
      expect.objectContaining({ name: 'Close family' }),
    );
    expect(manager.query.mock.calls[1]).toEqual([expect.stringContaining('UPDATE reader_lists SET name = $2'), [3, 'Close family']]);
    expect(manager.query).toHaveBeenLastCalledWith(REPLACE_LIST_MEMBERS_SQL, [3, [2]]);

    manager.query.mockReset().mockResolvedValueOnce([]);
    await expect(service.update(1, 4, { name: 'Theirs', memberIds: [] })).rejects.toEqual(code('READER_LIST_NOT_FOUND'));
  });

  it('deletes the writer’s own list, and answers anyone else’s as missing', async () => {
    dataSource.query.mockResolvedValueOnce([[], 1]);
    await expect(service.remove(1, 3)).resolves.toEqual({ success: true });
    expect(dataSource.query).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM reader_lists'), [3, 1]);

    dataSource.query.mockResolvedValueOnce([[], 0]);
    await expect(service.remove(1, 4)).rejects.toEqual(code('READER_LIST_NOT_FOUND'));
  });
});
