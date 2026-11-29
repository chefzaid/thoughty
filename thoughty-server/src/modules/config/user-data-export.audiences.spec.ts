import { createAccountActivityMock } from '@/modules/auth/account-activity/account-activity.test-helpers';
import { AUDIENCES_DOWNLOAD_SQL, collectAudiences } from './user-data-export.helpers';
import { UserDataExportService } from './user-data-export.service';

/** A repository with nothing in it, for the parts of the download these specs do not look at. */
const emptyRepository = () => ({
  find: jest.fn().mockResolvedValue([]),
  findOne: jest.fn().mockResolvedValue(null),
  query: jest.fn().mockResolvedValue([]),
});

const family = {
  id: 3,
  name: 'Family',
  createdAt: '2026-11-29T08:00:00Z',
  members: [{ userId: 2, username: 'bob' }],
};

/** The entries repository is the fourth of the 19 the service takes first; it reads the lists and audiences. */
function build(entryRepository: ReturnType<typeof emptyRepository>) {
  const repositories = Array.from({ length: 19 }, emptyRepository);
  repositories[3] = entryRepository;
  const timeCapsules = { reveal: jest.fn(async (rows: unknown[]) => rows) };
  const Service = UserDataExportService as unknown as new (...dependencies: unknown[]) => UserDataExportService;
  return new Service(
    ...repositories,
    timeCapsules,
    ...Array.from({ length: 7 }, emptyRepository),
    createAccountActivityMock(),
    ...Array.from({ length: 6 }, emptyRepository),
  );
}

describe('UserDataExportService reader lists and audiences', () => {
  it('writes the writer’s lists, and who each entry shared with selected people is for', async () => {
    const entries = emptyRepository();
    entries.find.mockResolvedValue([
      { id: 5, visibility: 'selected', tags: [] },
      { id: 6, visibility: 'private', tags: [] },
    ]);
    entries.query.mockImplementation(async (sql: string) =>
      sql === AUDIENCES_DOWNLOAD_SQL
        ? [{ reader_lists: [family], entry_audiences: [{ entryId: 5, readers: [{ userId: 4, username: 'dina' }], listIds: [3] }] }]
        : [{ locked: false }],
    );

    const download = await build(entries).downloadData(1);

    expect(download.readerLists).toEqual([family]);
    expect(download.entries).toEqual([
      expect.objectContaining({ id: 5, visibility: 'selected', audience: { readers: [{ userId: 4, username: 'dina' }], listIds: [3] } }),
      expect.objectContaining({ id: 6, audience: null }),
    ]);
    expect(entries.query).toHaveBeenCalledWith(AUDIENCES_DOWNLOAD_SQL, [1]);
  });

  it('reads no lists and no audiences as empty', async () => {
    const runner = { query: jest.fn().mockResolvedValue([]) };
    const audiences = await collectAudiences(runner, 1);
    expect(audiences.readerLists).toEqual([]);
    expect(audiences.byEntry.size).toBe(0);
    expect(AUDIENCES_DOWNLOAD_SQL).toContain("e.user_id = $1 AND e.visibility = 'selected'");
  });
});
