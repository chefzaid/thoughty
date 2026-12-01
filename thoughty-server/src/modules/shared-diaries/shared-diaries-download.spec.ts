import { collectSharedDiariesForDownload } from './shared-diaries-download';

describe('collectSharedDiariesForDownload', () => {
  it('reads every membership of the writer, with the co-writers of the diaries they own', async () => {
    const rows = [{ diaryId: 7, diaryName: 'Family', owner: 'ana', role: 'owner', coWriters: [] }];
    const runner = { query: jest.fn().mockResolvedValue(rows) };

    await expect(collectSharedDiariesForDownload(runner, 3)).resolves.toBe(rows);
    const [sql, parameters] = runner.query.mock.calls[0];
    expect(sql).toContain('WHERE m.user_id = $1');
    expect(sql).toContain("CASE WHEN m.role = 'owner'");
    expect(parameters).toEqual([3]);
  });
});
