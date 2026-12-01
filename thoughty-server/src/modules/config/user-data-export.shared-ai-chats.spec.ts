import { createAccountActivityMock } from '@/modules/auth/account-activity/account-activity.test-helpers';
import { UserDataExportService } from './user-data-export.service';

/** A repository with nothing in it, for the parts of the download these specs do not look at. */
const emptyRepository = () => ({
  find: jest.fn().mockResolvedValue([]),
  findOne: jest.fn().mockResolvedValue(null),
  query: jest.fn().mockResolvedValue([]),
});

/** The follows repository is the seventh the service takes; its raw queries read the shared AI chats too. */
function build(followRepository: ReturnType<typeof emptyRepository>) {
  const repositories = Array.from({ length: 19 }, emptyRepository);
  repositories[6] = followRepository;
  const timeCapsules = { reveal: jest.fn(async (rows: unknown[]) => rows) };
  const Service = UserDataExportService as unknown as new (...dependencies: unknown[]) => UserDataExportService;
  return new Service(...repositories, timeCapsules, ...Array.from({ length: 7 }, emptyRepository), createAccountActivityMock(), ...Array.from({ length: 6 }, emptyRepository));
}

describe('UserDataExportService shared AI chats', () => {
  it('carries the chats the writer shared, and the likes and comments they left on others’', async () => {
    const follows = emptyRepository();
    const shared = [{ entryId: 4, sharedAt: new Date('2026-12-01T09:00:00Z'), messages: [{ role: 'user', content: 'Why?' }], likeCount: 2, commentCount: 1 }];
    const likesGiven = [{ entryId: 9, likedAt: new Date('2026-12-01T10:00:00Z') }];
    const commentsWritten = [{ id: 3, entryId: 9, content: 'Same here', createdAt: new Date('2026-12-01T10:05:00Z') }];
    follows.query.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM shared_ai_chats sc')) return shared;
      if (sql.includes('FROM shared_ai_chat_likes l')) return likesGiven;
      if (sql.includes('FROM shared_ai_chat_comments c')) return commentsWritten;
      return [];
    });

    const data = await build(follows).downloadData(1);

    expect(data.sharedAiChats).toEqual({ shared, likesGiven, commentsWritten });
    const statements = follows.query.mock.calls.map(([sql]) => sql as string).filter((sql) => sql.includes('shared_ai_chat'));
    expect(statements).toHaveLength(3);
    // Who liked or commented on the writer's chats is the readers' data, never selected
    expect(statements[0]).not.toMatch(/\bl\.user_id|\bc\.user_id/);
    for (const [sql, parameters] of follows.query.mock.calls.filter(([sql]) => String(sql).includes('shared_ai_chat'))) {
      expect(sql).toContain('= $1');
      expect(parameters).toEqual([1]);
    }
  });

  it('holds empty lists for a writer who never shared a chat', async () => {
    const data = await build(emptyRepository()).downloadData(1);

    expect(data.sharedAiChats).toEqual({ shared: [], likesGiven: [], commentsWritten: [] });
  });
});
