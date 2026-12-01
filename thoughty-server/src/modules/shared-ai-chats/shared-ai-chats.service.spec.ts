import { SharedAiChatsService } from './shared-ai-chats.service';

describe('SharedAiChatsService', () => {
  const entryRepository = { findOne: jest.fn(), query: jest.fn() };
  const chatRepository = { query: jest.fn(), delete: jest.fn() };
  const service = new SharedAiChatsService(entryRepository as never, chatRepository as never);
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const sharedAt = new Date('2026-12-01T09:30:00Z');
  const calls = () => chatRepository.query.mock.calls.map(([sql]) => String(sql));

  beforeEach(() => {
    jest.clearAllMocks();
    entryRepository.findOne.mockResolvedValue({ id: 42, visibility: 'public' });
    entryRepository.query.mockResolvedValue([]);
    chatRepository.query.mockImplementation(async (sql: string) => {
      if (sql.includes('INSERT INTO shared_ai_chats')) return [{ id: 3 }];
      if (sql.includes('FROM shared_ai_chats sc')) return [{ shared_at: sharedAt, message_count: '4', up_to_date: true }];
      return [];
    });
  });

  it('reads the share state of the writer’s own entry', async () => {
    await expect(service.state(5, 42)).resolves.toEqual({
      entryId: 42,
      sharedAt: '2026-12-01T09:30:00.000Z',
      messageCount: 4,
      upToDate: true,
      entryShared: true,
    });
    expect(entryRepository.findOne).toHaveBeenCalledWith({ where: { id: 42, userId: 5 }, select: { id: true, visibility: true } });
    expect(chatRepository.query.mock.calls[0][1]).toEqual([42, 5]);
    expect(calls()[0]).toContain('COALESCE(sc.messages = h.messages, false) AS up_to_date');
  });

  it('says nothing is shared, and the entry is private, when that is so', async () => {
    entryRepository.findOne.mockResolvedValue({ id: 42, visibility: 'private' });
    chatRepository.query.mockResolvedValue([]);

    await expect(service.state(5, 42)).resolves.toEqual({
      entryId: 42,
      sharedAt: null,
      messageCount: 0,
      upToDate: false,
      entryShared: false,
    });
  });

  it('answers ENTRY_NOT_FOUND for an entry that is not the writer’s', async () => {
    entryRepository.findOne.mockResolvedValue(null);

    await expect(service.state(5, 42)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await expect(service.share(5, 42)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await expect(service.unshare(5, 42)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    expect(chatRepository.query).not.toHaveBeenCalled();
  });

  it('shares the chat the server keeps as it is now, or replaces the copy, and tells the open threads', async () => {
    await expect(service.share(5, 42)).resolves.toEqual(expect.objectContaining({ messageCount: 4, upToDate: true }));

    const [insert, parameters] = chatRepository.query.mock.calls[0] as [string, unknown[]];
    expect(insert).toContain('FROM ai_chat_histories h');
    expect(insert).toContain('jsonb_array_length(h.messages) > 0');
    expect(insert).toContain('DO UPDATE SET messages = EXCLUDED.messages, shared_at = EXCLUDED.shared_at');
    expect(parameters).toEqual([42, 5]);
    expect(calls().some((sql) => sql.includes('pg_notify'))).toBe(true);
    // Moderation may keep the writer from sharing
    expect(entryRepository.query).toHaveBeenCalledWith(expect.stringContaining('sharing_banned_at'), [5]);
  });

  it('refuses a private entry, a restricted writer, and an entry without a chat', async () => {
    entryRepository.findOne.mockResolvedValueOnce({ id: 42, visibility: 'private' });
    await expect(service.share(5, 42)).rejects.toEqual(code('AI_CHAT_ENTRY_PRIVATE'));

    entryRepository.query.mockResolvedValueOnce([{ '?column?': 1 }]);
    await expect(service.share(5, 42)).rejects.toEqual(code('SHARING_RESTRICTED'));
    expect(chatRepository.query).not.toHaveBeenCalled();

    chatRepository.query.mockResolvedValueOnce([]);
    await expect(service.share(5, 42)).rejects.toEqual(code('AI_CHAT_NOT_FOUND'));
    expect(calls()).toHaveLength(1);
  });

  it('unshares, telling the open threads only when there was a copy', async () => {
    chatRepository.delete.mockResolvedValueOnce({ affected: 1 });
    await service.unshare(5, 42);
    expect(chatRepository.delete).toHaveBeenCalledWith({ entryId: 42, userId: 5 });
    expect(calls().filter((sql) => sql.includes('pg_notify'))).toHaveLength(1);

    chatRepository.query.mockClear();
    chatRepository.delete.mockResolvedValueOnce({ affected: 0 });
    await service.unshare(5, 42);
    expect(calls().filter((sql) => sql.includes('pg_notify'))).toHaveLength(0);
  });
});
