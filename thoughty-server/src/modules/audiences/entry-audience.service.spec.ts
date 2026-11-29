import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EntryAudienceService } from './entry-audience.service';
import {
  ADD_ENTRY_AUDIENCE_SQL,
  APPROVED_FOLLOWERS_SQL,
  CLEAR_ENTRY_AUDIENCE_SQL,
  ENTRY_AUDIENCE_SQL,
  OWN_LISTS_SQL,
} from './audiences.sql';

const code = (value: string) => expect.objectContaining({ response: expect.objectContaining({ code: value }) });

describe('EntryAudienceService', () => {
  const manager = { query: jest.fn().mockResolvedValue([]) };
  const dataSource = {
    query: jest.fn(),
    transaction: jest.fn(async (work: (runner: typeof manager) => Promise<unknown>) => work(manager)),
  };
  const service = new EntryAudienceService(dataSource as never);

  beforeEach(() => jest.clearAllMocks());

  it('keeps or clears the readers of an entry that is not shared with selected people', async () => {
    await expect(service.plan(1, 'public', undefined)).resolves.toEqual({ kind: 'keep' });
    await expect(service.plan(1, 'private', { readerIds: [2], listIds: [] }, 'selected')).resolves.toEqual({ kind: 'clear' });
    // An entry already shared with selected people keeps them when saved without a new audience
    await expect(service.plan(1, 'selected', undefined, 'selected')).resolves.toEqual({ kind: 'keep' });
    expect(dataSource.query).not.toHaveBeenCalled();
  });

  it('asks for someone to share a new selected entry with', async () => {
    await expect(service.plan(1, 'selected', undefined, 'public')).rejects.toEqual(code('AUDIENCE_REQUIRED'));
    await expect(service.plan(1, 'selected', { readerIds: [], listIds: [] })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('takes only approved followers and the writer’s own lists, each once', async () => {
    dataSource.query.mockResolvedValueOnce([{ id: 2 }, { id: 3 }]).mockResolvedValueOnce([{ id: 9 }]);
    await expect(service.plan(1, 'selected', { readerIds: [2, 3, 2], listIds: [9, 9] })).resolves.toEqual({
      kind: 'replace',
      readerIds: [2, 3],
      listIds: [9],
    });
    expect(dataSource.query).toHaveBeenNthCalledWith(1, APPROVED_FOLLOWERS_SQL, [1, [2, 3]]);
    expect(dataSource.query).toHaveBeenNthCalledWith(2, OWN_LISTS_SQL, [1, [9]]);

    dataSource.query.mockResolvedValueOnce([{ id: 2 }]);
    await expect(service.plan(1, 'selected', { readerIds: [2, 4], listIds: [] })).rejects.toEqual(code('AUDIENCE_NOT_FOLLOWER'));
    dataSource.query.mockResolvedValueOnce([]);
    await expect(service.plan(1, 'selected', { readerIds: [], listIds: [8] })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('stores a plan in one transaction, or in the caller’s, and nothing to keep', async () => {
    await service.apply([5, 6], { kind: 'replace', readerIds: [2], listIds: [9] });
    expect(manager.query.mock.calls).toEqual([
      [CLEAR_ENTRY_AUDIENCE_SQL, [[5, 6]]],
      [ADD_ENTRY_AUDIENCE_SQL, [[5, 6], [2], [9]]],
    ]);

    const runner = { query: jest.fn() };
    await service.apply([5], { kind: 'clear' }, runner);
    expect(runner.query.mock.calls).toEqual([[CLEAR_ENTRY_AUDIENCE_SQL, [[5]]]]);

    await service.apply([5], { kind: 'keep' });
    await service.apply([], { kind: 'clear' });
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
  });

  it('shows its writer who an entry is shared with, and answers anyone else’s as missing', async () => {
    dataSource.query.mockResolvedValueOnce([
      { readers: [{ id: '2', username: 'bob', avatarUrl: null }], lists: [{ id: '9', name: 'Family' }], reader_ids: ['2', 3] },
    ]);
    await expect(service.find(1, 5)).resolves.toEqual({
      readers: [{ id: 2, username: 'bob', avatarUrl: null }],
      lists: [{ id: 9, name: 'Family' }],
      readerIds: [2, 3],
    });
    expect(dataSource.query).toHaveBeenCalledWith(ENTRY_AUDIENCE_SQL, [1, 5]);

    dataSource.query.mockResolvedValueOnce([]);
    await expect(service.find(1, 6)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
  });
});
