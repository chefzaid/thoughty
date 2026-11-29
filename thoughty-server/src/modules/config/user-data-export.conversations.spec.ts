import { createAccountActivityMock } from '@/modules/auth/account-activity/account-activity.test-helpers';
import { CONVERSATIONS_DOWNLOAD_SQL } from './user-data-export.helpers';
import { UserDataExportService } from './user-data-export.service';

/** A repository with nothing in it, for the parts of the download these specs do not look at. */
const emptyRepository = () => ({
  find: jest.fn().mockResolvedValue([]),
  findOne: jest.fn().mockResolvedValue(null),
  query: jest.fn().mockResolvedValue([]),
});

/** The follows repository is the seventh of the 19 the service takes first; it reads the conversations. */
function build(followRepository: ReturnType<typeof emptyRepository>) {
  const repositories = Array.from({ length: 19 }, emptyRepository);
  repositories[6] = followRepository;
  const timeCapsules = { reveal: jest.fn(async (rows: unknown[]) => rows) };
  const Service = UserDataExportService as unknown as new (
    ...dependencies: unknown[]
  ) => UserDataExportService;
  return new Service(
    ...repositories,
    timeCapsules,
    ...Array.from({ length: 7 }, emptyRepository),
    createAccountActivityMock(),
    ...Array.from({ length: 6 }, emptyRepository),
  );
}

const downloadRow = (overrides: Record<string, unknown>) => ({
  conversation_id: 7,
  conversation_created_at: new Date('2026-11-20T08:00:00Z'),
  is_group: false,
  group_name: null,
  request_status: null,
  request_sent_by_me: null,
  created_by_me: null,
  writer_id: 2,
  username: 'maya',
  members: null,
  message_id: null,
  sender_id: null,
  sender_username: null,
  body: null,
  entry_id: null,
  created_at: null,
  ...overrides,
});

describe('UserDataExportService conversations', () => {
  it('writes each conversation with its writer or its group and every message both ways with who wrote it and the entry it shared, an empty one included', async () => {
    const follows = emptyRepository();
    const created = new Date('2026-11-20T08:00:00Z');
    const sent = (id: number, senderId: number, username: string, body: string) => ({
      message_id: id,
      sender_id: senderId,
      sender_username: username,
      body,
      created_at: new Date(`2026-11-20T08:0${id - 29}:00Z`),
    });
    follows.query.mockResolvedValue([
      downloadRow({ ...sent(30, 1, 'alice', 'Hello'), entry_id: 42 }),
      downloadRow(sent(31, 2, 'maya', 'Hi!')),
      downloadRow({ conversation_id: 9, writer_id: 3, username: 'omar' }),
      downloadRow({
        conversation_id: 12,
        is_group: true,
        group_name: 'Sunday walkers',
        created_by_me: false,
        writer_id: null,
        username: null,
        members: [
          { userId: 2, username: 'maya' },
          { userId: 4, username: 'lena' },
        ],
        ...sent(32, 4, 'lena', 'Who is in?'),
      }),
    ]);

    const data = await build(follows).downloadData(1);

    expect(follows.query).toHaveBeenCalledWith(CONVERSATIONS_DOWNLOAD_SQL, [1]);
    expect(data.conversations).toEqual([
      {
        id: 7,
        with: { userId: 2, username: 'maya' },
        group: null,
        request: null,
        createdAt: created,
        messages: [
          {
            id: 30,
            sentByMe: true,
            from: { userId: 1, username: 'alice' },
            body: 'Hello',
            sharedEntryId: 42,
            sentAt: new Date('2026-11-20T08:01:00Z'),
          },
          {
            id: 31,
            sentByMe: false,
            from: { userId: 2, username: 'maya' },
            body: 'Hi!',
            sharedEntryId: null,
            sentAt: new Date('2026-11-20T08:02:00Z'),
          },
        ],
      },
      {
        id: 9,
        with: { userId: 3, username: 'omar' },
        group: null,
        request: null,
        createdAt: created,
        messages: [],
      },
      {
        id: 12,
        with: null,
        group: {
          name: 'Sunday walkers',
          createdByMe: false,
          members: [
            { userId: 2, username: 'maya' },
            { userId: 4, username: 'lena' },
          ],
        },
        request: null,
        createdAt: created,
        messages: [
          {
            id: 32,
            sentByMe: false,
            from: { userId: 4, username: 'lena' },
            body: 'Who is in?',
            sharedEntryId: null,
            sentAt: new Date('2026-11-20T08:03:00Z'),
          },
        ],
      },
    ]);
  });

  it('writes a group without members left as an empty list', async () => {
    const follows = emptyRepository();
    follows.query.mockResolvedValue([
      downloadRow({ is_group: true, created_by_me: true, writer_id: null, username: null }),
    ]);

    const data = await build(follows).downloadData(1);

    expect(data.conversations).toEqual([
      expect.objectContaining({ group: { name: null, createdByMe: true, members: [] } }),
    ]);
  });

  it('says where a message request stands and who sent it, a declined one as waiting to its sender', async () => {
    const follows = emptyRepository();
    follows.query.mockResolvedValue([
      downloadRow({ request_status: 'pending', request_sent_by_me: true }),
      downloadRow({ conversation_id: 9, request_status: 'accepted', request_sent_by_me: false }),
    ]);

    const data = await build(follows).downloadData(1);

    expect(data.conversations).toEqual([
      expect.objectContaining({ id: 7, request: { status: 'pending', sentByMe: true } }),
      expect.objectContaining({ id: 9, request: { status: 'accepted', sentByMe: false } }),
    ]);
    expect(CONVERSATIONS_DOWNLOAD_SQL).toContain(
      "WHEN c.request_status = 'declined' AND c.requested_by_id = $1 THEN 'pending'",
    );
  });

  it('leaves out the messages the writer deleted for themselves, one by one or with the conversation, and in a group those of writers blocked either way', () => {
    expect(CONVERSATIONS_DOWNLOAD_SQL).toContain('m.id > me.deleted_up_to_message_id');
    expect(CONVERSATIONS_DOWNLOAD_SQL).toContain(
      'SELECT 1 FROM message_deletions md WHERE md.message_id = m.id AND md.user_id = $1',
    );
    expect(CONVERSATIONS_DOWNLOAD_SQL).toContain('ub.blocked_id = m.sender_id');
  });
});
