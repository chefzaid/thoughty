import { inFeedFor } from '@/common/entry-audience';
import { NOTIFICATION_LIST_LIMIT, NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  const repository = { query: jest.fn() };
  const service = new NotificationsService(repository as never);
  const sql = (call: number) => repository.query.mock.calls[call][0] as string;

  beforeEach(() => jest.clearAllMocks());

  const row = (overrides: Record<string, unknown>) => ({
    type: 'comment',
    created_at: new Date('2026-11-21T08:30:00Z'),
    unread: true,
    actor_id: 2,
    username: 'maya',
    avatar_url: null,
    entry_id: null,
    entry_date: null,
    entry_index: null,
    entry_title: null,
    comment_id: null,
    comment_excerpt: null,
    conversation_id: null,
    message_count: null,
    message_excerpt: null,
    is_group: null,
    group_name: null,
    group_members: null,
    moderation_id: null,
    moderation_action: null,
    moderation_reason: null,
    moderation_deadline: null,
    moderation_until: null,
    admin_action_id: null,
    admin_action: null,
    diary_id: null,
    diary_name: null,
    diary_icon: null,
    ...overrides,
  });

  it('lists the newest notifications of each kind, with what each is about and whether it is new', async () => {
    repository.query
      .mockResolvedValueOnce([
        row({ entry_id: '42', entry_date: '2026-11-20', entry_index: 1, entry_title: 'Walk', comment_id: '7', comment_excerpt: 'Lovely' }),
        row({ type: 'entryLike', unread: false, actor_id: '3', username: 'sam', avatar_url: '/a.png', entry_id: 42, entry_date: '2026-11-20', entry_index: 1 }),
        row({ type: 'commentLike', entry_id: 50, entry_date: '2026-11-19', entry_index: 2, entry_title: 'Theirs', comment_id: 8, comment_excerpt: 'Mine' }),
        row({ type: 'follow', actor_id: 4, username: 'lee' }),
        row({ type: 'followRequest', actor_id: 6, username: 'pia' }),
        row({ type: 'message', actor_id: 7, username: 'noa', conversation_id: '9', message_count: '3', message_excerpt: 'See you' }),
        row({ type: 'diaryInvite', actor_id: 8, username: 'ida', diary_id: '12', diary_name: 'Our family', diary_icon: '🏡' }),
      ])
      .mockResolvedValueOnce([{ count: '3' }]);

    const result = await service.list(5);

    expect(repository.query).toHaveBeenCalledTimes(2);
    expect(repository.query.mock.calls.every(([, parameters]) => parameters[0] === 5)).toBe(true);
    expect(sql(0)).toContain(`LIMIT ${NOTIFICATION_LIST_LIMIT}`);
    expect(sql(0)).toContain('ORDER BY a.created_at DESC');
    expect(sql(0)).toContain('left(COALESCE(c.content, ac.content), 140)');
    expect(sql(0)).toContain('left(nm.body, 140)');
    expect(result.unreadCount).toBe(3);
    expect(result.notifications).toEqual([
      {
        id: 'comment:7',
        type: 'comment',
        createdAt: '2026-11-21T08:30:00.000Z',
        unread: true,
        actor: { id: 2, username: 'maya', avatarUrl: null },
        entry: { id: 42, date: '2026-11-20', index: 1, title: 'Walk' },
        comment: { id: 7, excerpt: 'Lovely' },
        conversation: null,
        moderation: null,
        aiAccess: null,
        diary: null,
      },
      expect.objectContaining({
        id: 'entryLike:42:3',
        unread: false,
        actor: { id: 3, username: 'sam', avatarUrl: '/a.png' },
        entry: { id: 42, date: '2026-11-20', index: 1, title: null },
        comment: null,
      }),
      expect.objectContaining({ id: 'commentLike:8:2', comment: { id: 8, excerpt: 'Mine' } }),
      expect.objectContaining({ id: 'follow:4', entry: null, comment: null }),
      expect.objectContaining({ id: 'followRequest:6', type: 'followRequest', entry: null, comment: null }),
      expect.objectContaining({
        id: 'message:9',
        type: 'message',
        actor: { id: 7, username: 'noa', avatarUrl: null },
        entry: null,
        comment: null,
        conversation: { id: 9, messageCount: 3, excerpt: 'See you', group: null },
      }),
      expect.objectContaining({
        id: 'diaryInvite:12',
        type: 'diaryInvite',
        actor: { id: 8, username: 'ida', avatarUrl: null },
        entry: null,
        diary: { id: 12, name: 'Our family', icon: '🏡' },
      }),
    ]);
  });

  it('reads every kind from where it is kept and leaves out what the reader must not be told about', async () => {
    repository.query.mockResolvedValueOnce([{ count: 0 }]);

    await expect(service.countUnread(5)).resolves.toBe(0);

    const statement = sql(0);
    expect(statement).toContain('SELECT COUNT(*)::int AS count');
    for (const table of ['entry_comments c', 'entry_likes l', 'comment_likes cl', 'user_follows f']) {
      expect(statement).toContain(`FROM ${table}`);
    }
    // An invite to a shared diary, until the reader accepts or declines it
    expect(statement).toContain("FROM diary_members dmi");
    expect(statement).toContain("dmi.user_id = $1 AND dmi.status = 'invited'");
    // A request waiting for the reader's approval is told apart from a follow
    expect(statement).toContain("CASE f.status WHEN 'pending' THEN 'followRequest' ELSE 'follow' END");
    // Unread messages, one notification per conversation dated by its newest unread message
    expect(statement).toContain('JOIN messages m ON m.conversation_id = me.conversation_id');
    expect(statement).toContain('m.id > me.last_read_message_id');
    expect(statement).toContain('SELECT DISTINCT ON (m.conversation_id)');
    expect(statement).toContain('COUNT(*) OVER (PARTITION BY m.conversation_id)');
    // A comment the writer hid, the reader's own doings, deleted accounts, blocks and mutes
    expect(statement).toContain('c.hidden_at IS NULL');
    expect(statement).toContain('a.actor_id <> $1');
    expect(statement).toContain('u.deleted_at IS NULL');
    expect(statement).toContain('a.actor_id NOT IN (SELECT id FROM hidden)');
    expect(statement).toContain('UNION SELECT muted_id FROM user_mutes WHERE user_id = $1');
    // Only about entries the feed still shows the reader: public, or shared with them
    expect(statement).toContain(inFeedFor('e', '$1'));
    expect(statement).toContain("e.visibility = 'public'");
    expect(statement).toContain("e.moderation_status = 'visible'");
    expect(statement).toContain('e.is_archived = false');
    expect(statement).toContain('e.deleted_at IS NULL');
    expect(statement).toContain('e.user_id NOT IN (SELECT id FROM blocked)');
    // New since last opened, or since ever without a row
    expect(statement).toContain("a.created_at > COALESCE(r.read_at, '-infinity'::timestamptz)");
  });

  it('names the group of a message notification by its name or its members, leaving out the hidden writers', async () => {
    repository.query
      .mockResolvedValueOnce([
        row({ type: 'message', actor_id: 7, username: 'noa', conversation_id: 12, message_count: 1, message_excerpt: 'Hi all', is_group: true, group_name: 'Walkers', group_members: [{ username: 'lena' }, { username: 'noa' }] }),
        row({ type: 'message', actor_id: 8, username: 'max', conversation_id: 13, message_count: 2, message_excerpt: 'Yo', is_group: true, group_members: null }),
      ])
      .mockResolvedValueOnce([{ count: 0 }]);

    const { notifications } = await service.list(5);

    expect(notifications.map((notification) => notification.conversation?.group)).toEqual([
      { name: 'Walkers', memberNames: ['lena', 'noa'] },
      { name: null, memberNames: [] },
    ]);
    // A group's messages from writers blocked either way, muted or deleted are not counted
    expect(sql(0)).toContain('m.sender_id NOT IN (SELECT id FROM hidden)');
    expect(sql(0)).toContain('ws.deleted_at IS NULL');
    expect(sql(0)).toContain('LEFT JOIN conversations gc ON gc.id = a.conversation_id');
  });

  it('tells the writer of a moderation decision, from no one, with its reason and its dates', async () => {
    repository.query
      .mockResolvedValueOnce([
        row({
          type: 'moderation', actor_id: null, username: null, entry_id: 42, entry_date: '2026-11-20', entry_index: 1,
          moderation_id: 3, moderation_action: 'request_private', moderation_reason: 'violence',
          moderation_deadline: new Date('2026-12-02T23:59:59Z'),
        }),
        row({
          type: 'moderation', actor_id: null, username: null, moderation_id: 4, moderation_action: 'suspend',
          moderation_reason: 'hate', moderation_until: new Date('2026-12-29T00:00:00Z'),
        }),
      ])
      .mockResolvedValueOnce([{ count: 2 }]);

    const { notifications } = await service.list(5);

    expect(notifications).toEqual([
      expect.objectContaining({
        id: 'moderation:3',
        type: 'moderation',
        actor: null,
        entry: { id: 42, date: '2026-11-20', index: 1, title: null },
        moderation: { action: 'request_private', reason: 'violence', deadline: '2026-12-02T23:59:59.000Z', until: null },
      }),
      expect.objectContaining({
        id: 'moderation:4',
        entry: null,
        moderation: { action: 'suspend', reason: 'hate', deadline: null, until: '2026-12-29T00:00:00.000Z' },
      }),
    ]);
    // Every decision about the writer but a dismissal (they never knew of the reports), whatever became of the entry
    expect(sql(0)).toContain("WHERE ma.writer_id = $1 AND ma.action <> 'dismiss'");
    expect(sql(0)).toContain("WHERE (a.type IN ('moderation', 'aiAccess') OR (");
    expect(sql(0)).toContain('LEFT JOIN moderation_actions ma ON ma.id = a.moderation_id');
  });

  it('tells the writer an admin turned AI off for them or back on, from no one, without why', async () => {
    repository.query
      .mockResolvedValueOnce([
        row({ type: 'aiAccess', actor_id: null, username: null, admin_action_id: 9, admin_action: 'ai_enable' }),
        row({ type: 'aiAccess', actor_id: null, username: null, admin_action_id: '8', admin_action: 'ai_disable' }),
      ])
      .mockResolvedValueOnce([{ count: 1 }]);

    const { notifications } = await service.list(5);

    expect(notifications).toEqual([
      expect.objectContaining({ id: 'aiAccess:9', type: 'aiAccess', actor: null, entry: null, moderation: null, aiAccess: { enabled: true } }),
      expect.objectContaining({ id: 'aiAccess:8', aiAccess: { enabled: false } }),
    ]);
    expect(sql(0)).toContain("WHERE aa.writer_id = $1 AND aa.action IN ('ai_disable', 'ai_enable')");
    expect(sql(0)).toContain('LEFT JOIN admin_actions aa ON aa.id = a.admin_action_id');
    // The note and the admin are never read
    expect(sql(0)).not.toContain('aa.note');
    expect(sql(0)).not.toContain('aa.admin_id');
  });

  it('tells the writer of likes and comments on the AI chat they shared, about its entry', async () => {
    const entry = { entry_id: 42, entry_date: '2026-11-30', entry_index: 1, entry_title: 'Walk' };
    repository.query
      .mockResolvedValueOnce([
        row({ type: 'aiChatComment', ...entry, comment_id: 12, comment_excerpt: 'Good question' }),
        row({ type: 'aiChatLike', ...entry, actor_id: 3, username: 'lena' }),
      ])
      .mockResolvedValueOnce([{ count: 2 }]);

    const { notifications } = await service.list(5);

    expect(notifications).toEqual([
      expect.objectContaining({
        id: 'aiChatComment:12',
        type: 'aiChatComment',
        entry: { id: 42, date: '2026-11-30', index: 1, title: 'Walk' },
        comment: { id: 12, excerpt: 'Good question' },
      }),
      expect.objectContaining({ id: 'aiChatLike:42:3', type: 'aiChatLike', comment: null }),
    ]);
    // From the chats the reader shared, under the same rule as the entry they are about
    expect(sql(0)).toContain('JOIN shared_ai_chats sch ON sch.id = sl.shared_chat_id');
    expect(sql(0)).toContain('WHERE sch.user_id = $1');
    expect(sql(0)).toContain('WHERE scc.user_id = $1');
    expect(sql(0)).toContain("LEFT JOIN shared_ai_chat_comments ac ON ac.id = a.comment_id AND a.type = 'aiChatComment'");
    expect(sql(0)).toContain("LEFT JOIN entry_comments c ON c.id = a.comment_id AND a.type <> 'aiChatComment'");
  });

  it('counts nothing when the database answers no row', async () => {
    repository.query.mockResolvedValueOnce([]);

    await expect(service.countUnread(5)).resolves.toBe(0);
  });

  it('marks everything until now as read, never moving the time back', async () => {
    repository.query.mockResolvedValueOnce([]);

    await service.markRead(5);

    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO notification_reads'), [5]);
    expect(sql(0)).toContain('GREATEST(notification_reads.read_at, EXCLUDED.read_at)');
  });
});
