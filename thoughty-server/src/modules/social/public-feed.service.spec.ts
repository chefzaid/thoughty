import { inFeedFor } from '@/common/entry-audience';
import { PublicFeedService } from './public-feed.service';

function createQueryBuilder() {
  const qb: Record<string, jest.Mock> = {
    addOrderBy: jest.fn(() => qb),
    andWhere: jest.fn(() => qb),
    getCount: jest.fn(),
    getMany: jest.fn(),
    innerJoin: jest.fn(() => qb),
    leftJoinAndSelect: jest.fn(() => qb),
    limit: jest.fn(() => qb),
    offset: jest.fn(() => qb),
    orderBy: jest.fn(() => qb),
    select: jest.fn(() => qb),
    where: jest.fn(() => qb),
  };
  return qb;
}

describe('PublicFeedService', () => {
  const repository = { createQueryBuilder: jest.fn(), query: jest.fn() };
  const followRepository = { find: jest.fn() };
  const commentQb: Record<string, jest.Mock> = {};
  const commentRepository = { createQueryBuilder: jest.fn(() => commentQb) };
  const likesService = { summarizeEntryLikes: jest.fn() };
  const savedEntriesService = { findSavedIds: jest.fn() };
  const entrySearchService = { prepare: jest.fn() };
  let service: PublicFeedService;

  beforeEach(() => {
    jest.clearAllMocks();
    for (const method of ['innerJoin', 'select', 'addSelect', 'where', 'andWhere', 'groupBy']) {
      commentQb[method] = jest.fn(() => commentQb);
    }
    commentQb.getRawMany = jest.fn().mockResolvedValue([]);
    followRepository.find.mockResolvedValue([]);
    likesService.summarizeEntryLikes.mockResolvedValue(new Map());
    savedEntriesService.findSavedIds.mockResolvedValue(new Set());
    repository.query.mockResolvedValue([]);
    service = new PublicFeedService(
      repository as never,
      followRepository as never,
      commentRepository as never,
      likesService as never,
      savedEntriesService as never,
      entrySearchService as never,
    );
  });

  const emptyFeedQuery = () => {
    const qb = createQueryBuilder();
    qb.getCount.mockResolvedValue(0);
    qb.getMany.mockResolvedValue([]);
    repository.createQueryBuilder.mockReturnValue(qb);
    return qb;
  };

  it('returns a narrow, paginated community feed', async () => {
    const qb = createQueryBuilder();
    const createdAt = new Date('2026-08-01T10:00:00Z');
    qb.getCount.mockResolvedValue(12);
    qb.getMany.mockResolvedValue([
      {
        id: 8,
        date: '2026-08-01',
        index: 1,
        title: 'What I learned',
        timeOfDay: '21:15',
        tags: ['growth'],
        content: 'A public reflection ![The pier](attachment:5)',
        format: 'markdown',
        mood: 2,
        feelings: ['lonely'],
        createdAt,
        user: {
          id: 3,
          username: 'writer',
          avatarUrl: '/avatar.png',
          email: 'private@example.com',
          followersByApproval: false,
        },
      },
    ]);
    repository.createQueryBuilder.mockReturnValue(qb);
    followRepository.find.mockResolvedValue([{ followedId: 3, status: 'approved' }]);
    commentQb.getRawMany.mockResolvedValue([{ entryId: '8', count: '4' }]);
    likesService.summarizeEntryLikes.mockResolvedValue(
      new Map([[8, { likeCount: 6, liked: true }]]),
    );
    savedEntriesService.findSavedIds.mockResolvedValue(new Set([8]));
    repository.query.mockResolvedValue([{ entry_id: '8' }]);

    await expect(service.getFeed(7, { page: 2, limit: 5 })).resolves.toEqual({
      entries: [
        {
          id: 8,
          date: '2026-08-01',
          index: 1,
          title: 'What I learned',
          timeOfDay: '21:15',
          tags: ['growth'],
          // Attachments stay private: the feed gets the alt text
          content: 'A public reflection The pier',
          format: 'markdown',
          createdAt,
          commentCount: 4,
          likeCount: 6,
          liked: true,
          saved: true,
          aiChatShared: true,
          visibility: 'public',
          locked: false,
          author: {
            id: 3,
            username: 'writer',
            avatarUrl: '/avatar.png',
            isFollowed: true,
            followRequested: false,
            approvalRequired: false,
          },
        },
      ],
      total: 12,
      page: 2,
      totalPages: 3,
      hasMore: true,
    });
    expect(qb.select).toHaveBeenCalledWith(
      expect.arrayContaining([
        'e.title',
        'e.timeOfDay',
        'e.content',
        'u.id',
        'u.username',
        'u.avatarUrl',
        'u.followersByApproval',
      ]),
    );
    // Recorded moods are private: the feed neither reads nor returns them
    expect(qb.select.mock.calls[0][0]).not.toEqual(expect.arrayContaining(['e.mood']));
    expect(qb.select.mock.calls[0][0]).not.toEqual(expect.arrayContaining(['e.feelings']));
    // The one rule for what the feed shows the reader: public entries and those shared with them
    expect(qb.andWhere).toHaveBeenCalledWith(inFeedFor('e', ':feedViewerId'), { feedViewerId: 7 });
    expect(qb.andWhere).toHaveBeenCalledWith('e.user_id != :userId', { userId: 7 });
    expect(qb.andWhere).toHaveBeenCalledWith('u.deleted_at IS NULL');
    expect(qb.orderBy).toHaveBeenCalledWith('e.createdAt', 'DESC');
    expect(qb.addOrderBy).toHaveBeenCalledWith('e.id', 'DESC');
    expect(qb.offset).toHaveBeenCalledWith(5);
    expect(qb.limit).toHaveBeenCalledWith(5);
    // Which of the page's entries carry a shared AI chat, read in one query
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('FROM shared_ai_chats'), [[8]]);
    expect(qb.innerJoin).not.toHaveBeenCalled();
    expect(savedEntriesService.findSavedIds).toHaveBeenCalledWith(7, [8]);
    expect(followRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({ select: { followedId: true, status: true } }),
    );
    expect(commentQb.where).toHaveBeenCalledWith('c.entry_id IN (:...entryIds)', { entryIds: [8] });
    expect(commentQb.andWhere).toHaveBeenCalledWith('u.deleted_at IS NULL');
    // Hidden comments count only for the entry's writer and their own writer
    expect(commentQb.innerJoin).toHaveBeenCalledWith('c.entry', 'ce');
    expect(commentQb.andWhere).toHaveBeenCalledWith(
      '(c.hidden_at IS NULL OR c.user_id = :userId OR ce.user_id = :userId)',
      { userId: 7 },
    );
  });

  it('limits the following scope to followed authors and the topics followed by others', async () => {
    const qb = emptyFeedQuery();

    await service.getFeed(7, { scope: 'following' });

    const [condition, parameters] = qb.andWhere.mock.calls.find(([sql]) =>
      String(sql).includes('topic_follows'),
    )!;
    expect(condition).toContain(
      "e.user_id IN (SELECT f.followed_id FROM user_follows f WHERE f.follower_id = :userId AND f.status = 'approved')",
    );
    // A followed topic brings in other writers' entries carrying it, never the reader's own, and only those
    // the reader may read (a teaser has no tags to show why it would be there)
    expect(condition).toContain('OR (e.user_id <> :userId AND EXISTS (');
    expect(condition).toContain('aw.followers_by_approval');
    expect(condition).toContain(
      'tf.user_id = :userId AND tf.tag IN (SELECT lower(et.tag) FROM unnest(e.tags) AS et(tag))',
    );
    expect(parameters).toEqual({ userId: 7 });
    expect(followRepository.find).not.toHaveBeenCalled();
    expect(commentRepository.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('narrows any tab to a topic, ignoring case', async () => {
    const qb = emptyFeedQuery();

    await service.getFeed(7, { scope: 'saved', tag: 'Gratitude' });

    expect(qb.andWhere).toHaveBeenCalledWith(
      'lower(:topic) IN (SELECT lower(ft.tag) FROM unnest(e.tags) AS ft(tag))',
      { topic: 'Gratitude' },
    );
    expect(qb.innerJoin).toHaveBeenCalledWith('saved_entries', 's', expect.any(String), { userId: 7 });
    expect(entrySearchService.prepare).not.toHaveBeenCalled();
  });

  it('finds entries by their words with the journal search', async () => {
    const qb = emptyFeedQuery();
    entrySearchService.prepare.mockResolvedValue({
      kind: 'text',
      text: 'river',
      matchQuery: "'river':*",
      terms: [{ text: 'river', prefix: true }],
    });

    await service.getFeed(7, { search: 'river' });

    expect(entrySearchService.prepare).toHaveBeenCalledWith('river');
    expect(qb.andWhere).toHaveBeenCalledWith(
      '(e.search_vector @@ CAST(:searchQuery AS tsquery) OR e.tags @> :searchTags)',
      { searchQuery: "'river':*", searchTags: ['river'] },
    );
  });

  it('matches a search of symbols literally, and ignores a blank one', async () => {
    const qb = emptyFeedQuery();
    entrySearchService.prepare.mockResolvedValueOnce({ kind: 'literal', text: '50%' });

    await service.getFeed(7, { search: '50%' });
    expect(qb.andWhere).toHaveBeenCalledWith(
      '(e.content ILIKE :searchPattern OR e.title ILIKE :searchPattern OR e.tags @> :searchTags)',
      { searchPattern: String.raw`%50\%%`, searchTags: ['50%'] },
    );

    const blank = emptyFeedQuery();
    entrySearchService.prepare.mockResolvedValueOnce(null);
    await service.getFeed(7, { search: '   ' });
    expect(blank.andWhere).not.toHaveBeenCalledWith(expect.stringContaining('search_vector'), expect.anything());
    expect(blank.andWhere).not.toHaveBeenCalledWith(expect.stringContaining('ILIKE'), expect.anything());
  });

  it('scopes the preview to the authenticated user', async () => {
    const qb = createQueryBuilder();
    qb.getCount.mockResolvedValue(0);
    qb.getMany.mockResolvedValue([]);
    repository.createQueryBuilder.mockReturnValue(qb);

    await expect(service.getFeed(7, { scope: 'mine' })).resolves.toEqual({
      entries: [],
      total: 0,
      page: 1,
      totalPages: 0,
      hasMore: false,
    });
    expect(qb.andWhere).toHaveBeenCalledWith('e.user_id = :userId', { userId: 7 });
  });

  it('never marks the current user as followed', async () => {
    const qb = createQueryBuilder();
    qb.getCount.mockResolvedValue(1);
    qb.getMany.mockResolvedValue([
      {
        id: 1,
        date: '2026-08-01',
        index: 1,
        tags: [],
        content: 'Mine ![as typed](attachment:5)',
        format: 'plain',
        createdAt: new Date(),
        user: { id: 7, username: 'me', avatarUrl: null },
      },
    ]);
    repository.createQueryBuilder.mockReturnValue(qb);

    const result = await service.getFeed(7, { scope: 'mine' });

    expect(result.entries[0].author.isFollowed).toBe(false);
    expect(result.entries[0].content).toBe('Mine ![as typed](attachment:5)');
    expect(result.entries[0].commentCount).toBe(0);
    expect(result.entries[0]).toEqual(
      expect.objectContaining({ likeCount: 0, liked: false, saved: false }),
    );
    expect(followRepository.find).not.toHaveBeenCalled();
  });

  it('lists the reader’s saved entries by others, the most recently saved first', async () => {
    const qb = createQueryBuilder();
    qb.getCount.mockResolvedValue(1);
    qb.getMany.mockResolvedValue([
      {
        id: 4,
        date: '2026-08-02',
        index: 1,
        tags: [],
        content: 'Kept for later',
        format: 'plain',
        createdAt: new Date(),
        user: { id: 3, username: 'writer', avatarUrl: null },
      },
    ]);
    repository.createQueryBuilder.mockReturnValue(qb);

    const result = await service.getFeed(7, { scope: 'saved' });

    expect(qb.andWhere).toHaveBeenCalledWith('e.user_id != :userId', { userId: 7 });
    expect(qb.innerJoin).toHaveBeenCalledWith(
      'saved_entries',
      's',
      's.entry_id = e.id AND s.user_id = :userId',
      { userId: 7 },
    );
    expect(qb.orderBy).toHaveBeenCalledWith('s.created_at', 'DESC');
    expect(qb.addOrderBy).toHaveBeenCalledWith('e.id', 'DESC');
    expect(result.entries[0].saved).toBe(true);
    expect(savedEntriesService.findSavedIds).not.toHaveBeenCalled();
  });

  it('shows one entry asked for by its id wherever it would be, keeping blocks out but not muted writers', async () => {
    const qb = createQueryBuilder();
    qb.getCount.mockResolvedValue(1);
    qb.getMany.mockResolvedValue([
      {
        id: 9,
        date: '2026-08-03',
        index: 1,
        tags: [],
        content: 'Mine, commented on',
        format: 'plain',
        createdAt: new Date(),
        user: { id: 7, username: 'reader', avatarUrl: null },
      },
    ]);
    repository.createQueryBuilder.mockReturnValue(qb);
    savedEntriesService.findSavedIds.mockResolvedValue(new Set());

    const result = await service.getFeed(7, { scope: 'saved', entry: 9 });

    expect(qb.andWhere).toHaveBeenCalledWith('e.id = :entryId', { entryId: 9 });
    expect(qb.orderBy).toHaveBeenCalledWith('e.createdAt', 'DESC');
    const conditions = qb.andWhere.mock.calls.map(([sql]) => String(sql));
    expect(conditions.some((sql) => sql.includes('user_blocks'))).toBe(true);
    expect(conditions.some((sql) => sql.includes('user_mutes'))).toBe(false);
    expect(conditions).not.toContain('e.user_id != :userId');
    expect(qb.innerJoin).not.toHaveBeenCalledWith('saved_entries', 's', expect.anything(), expect.anything());
    // Asked for from the Saved tab, it is saved only when it really is
    expect(savedEntriesService.findSavedIds).toHaveBeenCalledWith(7, [9]);
    expect(result.entries.map((entry) => entry.id)).toEqual([9]);
    expect(result.entries[0].saved).toBe(false);
  });

  const approvingWriterEntry = (id: number, authorId: number) => ({
    id,
    date: '2026-08-04',
    index: 2,
    title: 'Letters to my sister',
    timeOfDay: '07:10',
    tags: ['family'],
    content: 'Something only my followers read',
    format: 'markdown',
    createdAt: new Date('2026-08-04T07:10:00Z'),
    user: { id: authorId, username: 'noor', avatarUrl: null, followersByApproval: true },
  });

  it('gives only a teaser of an approving writer\'s entry to a reader they have not approved', async () => {
    const qb = createQueryBuilder();
    qb.getCount.mockResolvedValue(3);
    qb.getMany.mockResolvedValue([
      approvingWriterEntry(10, 3),
      approvingWriterEntry(11, 4),
      approvingWriterEntry(12, 5),
    ]);
    repository.createQueryBuilder.mockReturnValue(qb);
    // Asked to follow 4 and still waiting; 5 approved the follow
    followRepository.find.mockResolvedValue([
      { followedId: 4, status: 'pending' },
      { followedId: 5, status: 'approved' },
    ]);
    likesService.summarizeEntryLikes.mockResolvedValue(new Map([[10, { likeCount: 3, liked: true }]]));
    commentQb.getRawMany.mockResolvedValue([{ entryId: '10', count: '2' }]);
    savedEntriesService.findSavedIds.mockResolvedValue(new Set([10]));

    const { entries } = await service.getFeed(7, {});

    expect(entries[0]).toEqual({
      id: 10,
      date: '2026-08-04',
      index: 2,
      title: 'Letters to my sister',
      timeOfDay: null,
      tags: [],
      content: '',
      format: 'plain',
      createdAt: new Date('2026-08-04T07:10:00Z'),
      commentCount: 0,
      likeCount: 0,
      liked: false,
      saved: true,
      // A teaser tells nothing of a chat shared under it
      aiChatShared: false,
      visibility: 'public',
      locked: true,
      author: {
        id: 3,
        username: 'noor',
        avatarUrl: null,
        isFollowed: false,
        followRequested: false,
        approvalRequired: true,
      },
    });
    expect(JSON.stringify(entries[0])).not.toContain('only my followers');
    expect(entries[1]).toEqual(
      expect.objectContaining({
        locked: true,
        content: '',
        author: expect.objectContaining({ isFollowed: false, followRequested: true }),
      }),
    );
    expect(entries[2]).toEqual(
      expect.objectContaining({
        locked: false,
        content: 'Something only my followers read',
        tags: ['family'],
        author: expect.objectContaining({ isFollowed: true, approvalRequired: true }),
      }),
    );
  });

  it('never gives a teaser of the reader\'s own entries', async () => {
    const qb = createQueryBuilder();
    qb.getCount.mockResolvedValue(1);
    qb.getMany.mockResolvedValue([approvingWriterEntry(10, 7)]);
    repository.createQueryBuilder.mockReturnValue(qb);

    const { entries } = await service.getFeed(7, { scope: 'mine' });

    expect(entries[0]).toEqual(expect.objectContaining({ locked: false, content: 'Something only my followers read' }));
  });

  it('keeps teasers out of a topic and a search, whose words they do not show', async () => {
    const plain = emptyFeedQuery();
    await service.getFeed(7, {});
    expect(plain.andWhere).not.toHaveBeenCalledWith(expect.stringContaining('followers_by_approval'), expect.anything());

    const topic = emptyFeedQuery();
    await service.getFeed(7, { tag: 'family' });
    expect(topic.andWhere).toHaveBeenCalledWith(expect.stringContaining('followers_by_approval'), { viewerId: 7 });

    const search = emptyFeedQuery();
    entrySearchService.prepare.mockResolvedValueOnce({ kind: 'literal', text: 'sister' });
    await service.getFeed(7, { search: 'sister' });
    expect(search.andWhere).toHaveBeenCalledWith(expect.stringContaining('followers_by_approval'), { viewerId: 7 });
  });
});
