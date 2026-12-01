import { createAccountActivityMock } from '@/modules/auth/account-activity/account-activity.test-helpers';
import { UserDataExportService } from './user-data-export.service';

/** A repository with nothing in it, for the parts of the download these specs do not look at. */
const emptyRepository = () => ({
  find: jest.fn().mockResolvedValue([]),
  findOne: jest.fn().mockResolvedValue(null),
  query: jest.fn().mockResolvedValue([]),
});

/** The entries repository is the fourth the service takes; its raw queries read the AI chats too. */
function build(entryRepository: ReturnType<typeof emptyRepository>) {
  const repositories = Array.from({ length: 19 }, emptyRepository);
  repositories[3] = entryRepository;
  const timeCapsules = { reveal: jest.fn(async (rows: unknown[]) => rows) };
  const Service = UserDataExportService as unknown as new (...dependencies: unknown[]) => UserDataExportService;
  return new Service(...repositories, timeCapsules, ...Array.from({ length: 7 }, emptyRepository), createAccountActivityMock(), ...Array.from({ length: 6 }, emptyRepository));
}

describe('UserDataExportService AI chats', () => {
  it('carries the writer’s own chats with the AI about their entries, beside the copies they shared', async () => {
    const entries = emptyRepository();
    const chats = [
      {
        entryId: 4,
        messages: [
          { role: 'user', content: 'Why do I walk at night?' },
          { role: 'assistant', content: 'Maybe the quiet.' },
        ],
        createdAt: new Date('2026-11-30T09:00:00Z'),
        updatedAt: new Date('2026-12-01T08:00:00Z'),
      },
    ];
    entries.query.mockImplementation(async (sql: string) => (sql.includes('FROM ai_chat_histories') ? chats : []));

    const data = await build(entries).downloadData(1);

    expect(data.aiChats).toEqual(chats);
    expect(data.sharedAiChats).toEqual({ shared: [], likesGiven: [], commentsWritten: [] });
    const [[sql, parameters]] = entries.query.mock.calls.filter(([statement]) => String(statement).includes('ai_chat_histories'));
    // Only the writer's own, bound as a parameter
    expect(sql).toContain('WHERE user_id = $1');
    expect(parameters).toEqual([1]);
  });

  it('holds an empty list for a writer who never discussed an entry with the AI', async () => {
    expect((await build(emptyRepository()).downloadData(1)).aiChats).toEqual([]);
  });
});
