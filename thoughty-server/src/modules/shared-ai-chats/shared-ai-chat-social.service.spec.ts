import { MAX_LISTED_AI_CHAT_COMMENTS, SharedAiChatSocialService } from './shared-ai-chat-social.service';

describe('SharedAiChatSocialService', () => {
  const entryQb = {
    innerJoin: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
    getExists: jest.fn(),
  };
  const sharedAt = new Date('2026-12-01T09:30:00Z');
  const entryRepository = { createQueryBuilder: jest.fn(() => entryQb), query: jest.fn() };
  const insertQb = {
    insert: jest.fn().mockReturnThis(),
    into: jest.fn().mockReturnThis(),
    values: jest.fn().mockReturnThis(),
    orIgnore: jest.fn().mockReturnThis(),
    execute: jest.fn(),
  };
  const likeRepository = { createQueryBuilder: jest.fn(() => insertQb), delete: jest.fn(), query: jest.fn() };
  const commentQb = {
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };
  const commentRepository = {
    createQueryBuilder: jest.fn(() => commentQb),
    create: jest.fn((value: object) => value),
    save: jest.fn(),
    findOneOrFail: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
    query: jest.fn(),
  };
  const commentPolicy = { stateFor: jest.fn(), assertMayComment: jest.fn() };
  const service = new SharedAiChatSocialService(
    entryRepository as never,
    likeRepository as never,
    commentRepository as never,
    commentPolicy as never,
  );
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const maya = { id: 5, username: 'maya', avatarUrl: null };
  const lena = { id: 7, username: 'lena', avatarUrl: '/a.png' };

  beforeEach(() => {
    jest.clearAllMocks();
    entryQb.getOne.mockResolvedValue({ id: 42, userId: 5, commentPolicy: null });
    entryRepository.query.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM shared_ai_chats')) {
        return [{ id: 3, messages: [{ role: 'user', content: 'Why?' }, { role: 'assistant', content: 'Because.' }], shared_at: sharedAt }];
      }
      if (sql.includes('FROM users WHERE id = $1')) return [{ id: 5, username: 'maya', avatar_url: null }];
      return [];
    });
    likeRepository.query.mockResolvedValue([{ like_count: '2', liked: true }]);
    commentPolicy.stateFor.mockResolvedValue({ commentPolicy: 'everyone', canComment: true });
    commentPolicy.assertMayComment.mockResolvedValue(undefined);
  });

  it('reads the shared copy with its likes and the newest comments, oldest first, for a reader of the entry', async () => {
    const createdAt = new Date('2026-12-01T10:00:00Z');
    commentQb.getManyAndCount.mockResolvedValue([
      [
        { id: 9, userId: 5, content: 'Thanks', createdAt, user: maya },
        { id: 8, userId: 7, content: 'Same', createdAt, user: lena },
      ],
      2,
    ]);

    await expect(service.read(7, 42)).resolves.toEqual({
      entryId: 42,
      sharedAt: '2026-12-01T09:30:00.000Z',
      messages: [{ role: 'user', content: 'Why?' }, { role: 'assistant', content: 'Because.' }],
      author: maya,
      likeCount: 2,
      liked: true,
      comments: [
        { id: 8, content: 'Same', createdAt: createdAt.toISOString(), author: lena, canDelete: true },
        { id: 9, content: 'Thanks', createdAt: createdAt.toISOString(), author: maya, canDelete: false },
      ],
      commentTotal: 2,
      commentPolicy: 'everyone',
      canComment: true,
    });
    // The entry's audience first, then the chat; muted and blocked writers' comments never
    expect(entryQb.where).toHaveBeenCalledWith('e.id = :entryId', { entryId: 42 });
    expect(commentQb.andWhere).toHaveBeenCalledWith(expect.stringContaining('user_blocks'), { viewerId: 7 });
    expect(commentQb.andWhere).toHaveBeenCalledWith(expect.stringContaining('user_mutes'), { viewerId: 7 });
    expect(commentQb.andWhere).toHaveBeenCalledWith('u.deleted_at IS NULL');
    expect(commentQb.take).toHaveBeenCalledWith(MAX_LISTED_AI_CHAT_COMMENTS);
    expect(likeRepository.query.mock.calls[0][0]).toContain('u.deleted_at IS NULL');
  });

  it('answers as missing outside the entry’s audience, and AI_CHAT_NOT_SHARED without a shared chat', async () => {
    entryQb.getOne.mockResolvedValueOnce(null);
    entryQb.getExists.mockResolvedValueOnce(false);
    await expect(service.read(7, 42)).rejects.toEqual(code('ENTRY_NOT_FOUND'));

    entryQb.getOne.mockResolvedValueOnce(null);
    entryQb.getExists.mockResolvedValueOnce(true);
    await expect(service.read(7, 42)).rejects.toEqual(code('FOLLOW_APPROVAL_REQUIRED'));

    entryRepository.query.mockResolvedValueOnce([]);
    await expect(service.read(7, 42)).rejects.toEqual(code('AI_CHAT_NOT_SHARED'));
    expect(commentQb.getManyAndCount).not.toHaveBeenCalled();
  });

  it('likes another writer’s chat and takes the like back, telling the writer’s bell', async () => {
    await expect(service.setLike(7, 42, true)).resolves.toEqual({ likeCount: 2, liked: true });
    expect(insertQb.values).toHaveBeenCalledWith({ sharedChatId: 3, userId: 7 });
    expect(insertQb.orIgnore).toHaveBeenCalled();
    const notify = likeRepository.query.mock.calls.find(([sql]) => String(sql).includes('pg_notify'));
    expect(notify?.[1][1]).toEqual([JSON.stringify({ type: 'entry', entryId: 42 }), JSON.stringify({ type: 'activity', userId: 5 })]);

    await service.setLike(7, 42, false);
    expect(likeRepository.delete).toHaveBeenCalledWith({ sharedChatId: 3, userId: 7 });
  });

  it('refuses a like of one’s own chat', async () => {
    await expect(service.setLike(5, 42, true)).rejects.toEqual(code('SOCIAL_CANNOT_LIKE_OWN_AI_CHAT'));
    expect(insertQb.execute).not.toHaveBeenCalled();
  });

  it('comments under the entry’s policy unless the reader may not share', async () => {
    const createdAt = new Date('2026-12-01T10:00:00Z');
    commentRepository.save.mockResolvedValue({ id: 11 });
    commentRepository.findOneOrFail.mockResolvedValue({ id: 11, userId: 7, content: 'Good one', createdAt, user: lena });

    await expect(service.comment(7, 42, 'Good one')).resolves.toEqual({
      id: 11,
      content: 'Good one',
      createdAt: createdAt.toISOString(),
      author: lena,
      canDelete: true,
    });
    expect(commentPolicy.assertMayComment).toHaveBeenCalledWith(7, { id: 42, userId: 5, commentPolicy: null });
    expect(commentRepository.create).toHaveBeenCalledWith({ sharedChatId: 3, userId: 7, content: 'Good one' });

    entryRepository.query.mockImplementation(async (sql: string) =>
      sql.includes('FROM shared_ai_chats') ? [{ id: 3, messages: [], shared_at: sharedAt }] : [{ '?column?': 1 }],
    );
    commentRepository.save.mockClear();
    await expect(service.comment(7, 42, 'Again')).rejects.toEqual(code('SHARING_RESTRICTED'));
    expect(commentRepository.save).not.toHaveBeenCalled();
  });

  it('deletes a comment for its writer or the chat’s, and answers as missing for anyone else', async () => {
    commentRepository.findOne.mockResolvedValue({ id: 11, userId: 7, sharedChat: { userId: 5 } });

    await expect(service.removeComment(7, 42, 11)).resolves.toEqual({ id: 11, deleted: true });
    await expect(service.removeComment(5, 42, 11)).resolves.toEqual({ id: 11, deleted: true });
    expect(commentRepository.findOne).toHaveBeenCalledWith({
      where: { id: 11, sharedChat: { entryId: 42 } },
      relations: { sharedChat: true },
    });
    await expect(service.removeComment(8, 42, 11)).rejects.toEqual(code('COMMENT_NOT_FOUND'));

    commentRepository.findOne.mockResolvedValue(null);
    await expect(service.removeComment(7, 42, 11)).rejects.toEqual(code('COMMENT_NOT_FOUND'));
    expect(commentRepository.delete).toHaveBeenCalledTimes(2);
  });

  it('counts no like when the database answers no row', async () => {
    likeRepository.query.mockResolvedValue([]);
    await expect(service.setLike(7, 42, false)).resolves.toEqual({ likeCount: 0, liked: false });
  });
});
