import { createAccountActivityMock } from '@/modules/auth/account-activity/account-activity.test-helpers';
import { UserDataExportService } from './user-data-export.service';

/** A repository with nothing in it, for the parts of the download these specs do not look at. */
const emptyRepository = () => ({
  find: jest.fn().mockResolvedValue([]),
  findOne: jest.fn().mockResolvedValue(null),
  query: jest.fn().mockResolvedValue([]),
});

/** The follows repository is the seventh the service takes; its raw queries read moderation too. */
function build(followRepository: ReturnType<typeof emptyRepository>) {
  const repositories = Array.from({ length: 19 }, emptyRepository);
  repositories[6] = followRepository;
  const timeCapsules = { reveal: jest.fn(async (rows: unknown[]) => rows) };
  const Service = UserDataExportService as unknown as new (...dependencies: unknown[]) => UserDataExportService;
  return new Service(...repositories, timeCapsules, ...Array.from({ length: 7 }, emptyRepository), createAccountActivityMock(), ...Array.from({ length: 6 }, emptyRepository));
}

describe('UserDataExportService moderation', () => {
  it('carries the sharing restriction, the reports about the writer’s entries, the decisions and the reports they sent', async () => {
    const follows = emptyRepository();
    const suspendedUntil = new Date('2026-12-29T00:00:00Z');
    const aboutMine = [{ entryId: 4, reason: 'hate', status: 'upheld', aiStatus: 'checked', aiSeverity: 'high' }];
    const decisions = [{ action: 'suspend', entryId: 4, reason: 'hate', until: suspendedUntil }];
    const sent = [{ entryId: 9, reason: 'spam', note: 'Same link everywhere' }];
    follows.query.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM users')) return [{ until: suspendedUntil, bannedAt: null }];
      if (sql.includes('JOIN entries e')) return aboutMine;
      if (sql.includes('FROM moderation_actions')) return decisions;
      if (sql.includes('WHERE reporter_id = $1')) return sent;
      return [];
    });

    const data = await build(follows).downloadData(1);

    expect(data.moderation).toEqual({
      sharingSuspendedUntil: suspendedUntil,
      sharingBannedAt: null,
      reportsAboutMyEntries: aboutMine,
      decisions,
      reportsSent: sent,
    });
    const statements = follows.query.mock.calls.map(([sql]) => sql as string).filter((sql) => sql.includes('entry_reports'));
    // Who reported the writer's entries, their notes and which admin decided are never selected
    expect(statements[0]).not.toContain('reporter_id');
    expect(statements[0]).not.toContain('note');
    expect(follows.query.mock.calls.some(([sql]) => String(sql).includes('admin_id'))).toBe(false);
  });

  it('says nothing is restricted for a writer moderation never touched', async () => {
    const data = await build(emptyRepository()).downloadData(1);

    expect(data.moderation).toEqual({
      sharingSuspendedUntil: null,
      sharingBannedAt: null,
      reportsAboutMyEntries: [],
      decisions: [],
      reportsSent: [],
    });
  });
});
