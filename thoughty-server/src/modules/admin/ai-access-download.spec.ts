import { collectAiAccessForDownload } from './ai-access-download';

describe('collectAiAccessForDownload', () => {
  it('gives the writer their AI access and its changes, never the admin nor the note', async () => {
    const changedAt = new Date('2026-11-30T09:00:00Z');
    const runner = {
      query: jest
        .fn()
        .mockResolvedValueOnce([{ value: changedAt.toISOString() }])
        .mockResolvedValueOnce([{ enabled: false, changedAt }]),
    };

    await expect(collectAiAccessForDownload(runner, 7)).resolves.toEqual({
      disabledAt: changedAt.toISOString(),
      changes: [{ enabled: false, changedAt }],
    });
    expect(runner.query.mock.calls[0][1]).toEqual([7, 'aiAccessDisabledAt']);
    expect(runner.query.mock.calls[1][0]).not.toMatch(/note|admin_id/);
  });

  it('says AI is on when no admin turned it off', async () => {
    const runner = { query: jest.fn().mockResolvedValue([]) };

    await expect(collectAiAccessForDownload(runner, 7)).resolves.toEqual({ disabledAt: null, changes: [] });
  });
});
