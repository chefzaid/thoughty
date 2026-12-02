import { EntryDiariesController } from './entry-diaries.controller';
import { collectEntryDiariesForDownload } from './entry-diaries-download';

describe('EntryDiariesController', () => {
  const service = { set: jest.fn().mockResolvedValue([4]), bulk: jest.fn().mockResolvedValue({ success: true, affectedCount: 1, skippedCount: 0 }) };
  const controller = new EntryDiariesController(service as never);
  const user = { userId: 7 } as never;

  it('sets an entry’s other diaries and answers them', async () => {
    await expect(controller.set(user, 3, { diaryIds: [4] })).resolves.toEqual({ diaryIds: [4] });
    expect(service.set).toHaveBeenCalledWith(7, 3, [4]);
  });

  it('adds or removes many entries at once', async () => {
    const dto = { ids: [1, 2], diaryId: 4, action: 'add' as const };
    await expect(controller.bulk(user, dto)).resolves.toEqual({ success: true, affectedCount: 1, skippedCount: 0 });
    expect(service.bulk).toHaveBeenCalledWith(7, dto);
  });
});

describe('collectEntryDiariesForDownload', () => {
  it('lists the writer’s entries’ other diaries, the recycle bin’s included', async () => {
    const runner = { query: jest.fn().mockResolvedValue([{ entryId: 1, diaryId: 4, diaryName: 'Family' }]) };

    await expect(collectEntryDiariesForDownload(runner, 7)).resolves.toEqual([{ entryId: 1, diaryId: 4, diaryName: 'Family' }]);
    const [sql, parameters] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('FROM entry_diaries ed');
    expect(sql).toContain('WHERE e.user_id = $1');
    expect(sql).not.toContain('deleted_at');
    expect(parameters).toEqual([7]);
  });
});
