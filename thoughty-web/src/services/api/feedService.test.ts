import { describe, expect, it, vi } from 'vitest';

import { createFeedService } from './feedService';

describe('feedService', () => {
  it('requests a scoped page and returns the feed response', async () => {
    const payload = {
      entries: [],
      total: 0,
      page: 2,
      totalPages: 0,
      hasMore: false,
    };
    const authFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));

    const result = await createFeedService(authFetch).fetchPublicFeed('mine', 2, 5);

    expect(authFetch).toHaveBeenCalledWith('/api/entries/feed?scope=mine&page=2&limit=5');
    expect(result).toEqual({ data: payload, error: null });
  });

  it('narrows the feed to a topic and a word search', async () => {
    const authFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ entries: [] }), { status: 200 }));

    await createFeedService(authFetch).fetchPublicFeed('community', 1, 10, { tag: 'self care', search: 'walk' });

    expect(authFetch).toHaveBeenCalledWith('/api/entries/feed?scope=community&page=1&limit=10&tag=self+care&search=walk');
  });

  it('follows a topic with PUT and unfollows it with DELETE, its tag encoded', async () => {
    const authFetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ tag: 'a/b', following: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ tag: 'a/b', following: false }), { status: 200 }));
    const service = createFeedService(authFetch);

    await expect(service.setTopicFollowing('A/B', true)).resolves.toEqual({ data: { tag: 'a/b', following: true }, error: null });
    await expect(service.setTopicFollowing('A/B', false)).resolves.toEqual({ data: { tag: 'a/b', following: false }, error: null });
    expect(authFetch).toHaveBeenNthCalledWith(1, '/api/follows/topics/A%2FB', { method: 'PUT' });
    expect(authFetch).toHaveBeenNthCalledWith(2, '/api/follows/topics/A%2FB', { method: 'DELETE' });
  });

  it('returns an API error without exposing a malformed response', async () => {
    const authFetch = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ message: 'Feed unavailable' }),
      { status: 503 },
    ));

    const result = await createFeedService(authFetch).fetchPublicFeed('community', 1);

    expect(result).toEqual({ data: null, error: 'Feed unavailable' });
  });

  it('returns a fallback error when the request throws', async () => {
    const authFetch = vi.fn().mockRejectedValue(new Error('offline'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const result = await createFeedService(authFetch).fetchPublicFeed('following', 1);

    expect(authFetch).toHaveBeenCalledWith('/api/entries/feed?scope=following&page=1&limit=10');
    expect(result).toEqual({ data: null, error: 'Failed to load the public feed' });
  });

  it('loads the followed users', async () => {
    const payload = { following: [{ id: 2, username: 'maya', avatarUrl: null, followedAt: '2026-09-01T00:00:00.000Z' }], followerCount: 1 };
    const authFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));

    const result = await createFeedService(authFetch).fetchFollows();

    expect(authFetch).toHaveBeenCalledWith('/api/follows');
    expect(result).toEqual({ data: payload, error: null });
  });

  it('follows with PUT and unfollows with DELETE', async () => {
    const authFetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ userId: 2, following: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'User not found' }), { status: 404 }));
    const service = createFeedService(authFetch);

    await expect(service.setFollowing(2, true)).resolves.toEqual({ data: { userId: 2, following: true }, error: null });
    await expect(service.setFollowing(9, false)).resolves.toEqual({ data: null, error: 'User not found' });
    expect(authFetch).toHaveBeenNthCalledWith(1, '/api/follows/2', { method: 'PUT' });
    expect(authFetch).toHaveBeenNthCalledWith(2, '/api/follows/9', { method: 'DELETE' });
  });

  it('lists, posts, and deletes entry comments', async () => {
    const comment = {
      id: 3,
      content: 'Hello',
      createdAt: '2026-09-01T00:00:00.000Z',
      author: { id: 2, username: 'maya', avatarUrl: null },
      canDelete: true,
    };
    const authFetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ comments: [comment], total: 1 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(comment), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 3, deleted: true }), { status: 200 }));
    const service = createFeedService(authFetch);

    await expect(service.fetchComments(8)).resolves.toEqual({ data: { comments: [comment], total: 1 }, error: null });
    await expect(service.addComment(8, 'Hello')).resolves.toEqual({ data: comment, error: null });
    await expect(service.deleteComment(8, 3)).resolves.toEqual({ data: { id: 3, deleted: true }, error: null });
    expect(authFetch).toHaveBeenNthCalledWith(1, '/api/entries/8/comments');
    expect(authFetch).toHaveBeenNthCalledWith(2, '/api/entries/8/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'Hello' }),
    });
    expect(authFetch).toHaveBeenNthCalledWith(3, '/api/entries/8/comments/3', { method: 'DELETE' });
  });

  it('sets who may comment, and hides and pins comments', async () => {
    const authFetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ id: 3 }), { status: 200 }));
    const service = createFeedService(authFetch);

    await expect(service.setCommentPolicy(8, 'followers')).resolves.toEqual({ data: { id: 3 }, error: null });
    await service.setCommentHidden(8, 3, true);
    await service.setCommentHidden(8, 3, false);
    await service.setCommentPinned(8, 3, true);
    await service.setCommentPinned(8, 3, false);

    expect(authFetch.mock.calls).toEqual([
      ['/api/entries/8/comment-policy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ policy: 'followers' }),
      }],
      ['/api/entries/8/comments/3/hidden', { method: 'PUT' }],
      ['/api/entries/8/comments/3/hidden', { method: 'DELETE' }],
      ['/api/entries/8/comments/3/pin', { method: 'PUT' }],
      ['/api/entries/8/comments/3/pin', { method: 'DELETE' }],
    ]);
  });

  it('gives the translated reason a comment or a change was refused', async () => {
    const refused = (code: string) => new Response(JSON.stringify({ statusCode: 403, code, message: 'No' }), { status: 403 });
    const authFetch = vi.fn()
      .mockResolvedValueOnce(refused('COMMENTS_CLOSED'))
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response('', { status: 500 }));
    const service = createFeedService(authFetch);

    await expect(service.addComment(8, 'Hi')).resolves.toEqual({ data: null, error: 'apiError_COMMENTS_CLOSED' });
    await expect(service.setCommentPolicy(8, 'closed')).resolves.toEqual({ data: null, error: 'commentPolicyUpdateError' });
    await expect(service.setCommentHidden(8, 3, true)).resolves.toEqual({ data: null, error: 'commentUpdateError' });
    await expect(service.setCommentPinned(8, 3, true)).resolves.toEqual({ data: null, error: 'commentUpdateError' });
  });

  it('likes and unlikes entries and comments', async () => {
    const authFetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ liked: true, likeCount: 1 }), { status: 200 }));
    const service = createFeedService(authFetch);

    await expect(service.setEntryLike(8, true)).resolves.toEqual({ data: { liked: true, likeCount: 1 }, error: null });
    await service.setEntryLike(8, false);
    await service.setCommentLike(8, 3, true);
    await service.setCommentLike(8, 3, false);

    expect(authFetch.mock.calls).toEqual([
      ['/api/entries/8/like', { method: 'PUT' }],
      ['/api/entries/8/like', { method: 'DELETE' }],
      ['/api/entries/8/comments/3/like', { method: 'PUT' }],
      ['/api/entries/8/comments/3/like', { method: 'DELETE' }],
    ]);
  });

  it('saves and unsaves an entry', async () => {
    const authFetch = vi.fn().mockImplementation(async (_url: string, options?: RequestInit) => new Response(
      JSON.stringify({ saved: options?.method === 'PUT' }),
      { status: 200 },
    ));
    const service = createFeedService(authFetch);

    await expect(service.setEntrySaved(8, true)).resolves.toEqual({ data: { saved: true }, error: null });
    await expect(service.setEntrySaved(8, false)).resolves.toEqual({ data: { saved: false }, error: null });
    expect(authFetch.mock.calls).toEqual([
      ['/api/entries/8/save', { method: 'PUT' }],
      ['/api/entries/8/save', { method: 'DELETE' }],
    ]);
  });

  it('loads the leaderboard for a period', async () => {
    const payload = { period: 'week', mostActiveAuthors: [], mostLikedEntries: [], mostCommentedEntries: [] };
    const authFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));

    await expect(createFeedService(authFetch).fetchLeaderboard('week')).resolves.toEqual({ data: payload, error: null });
    expect(authFetch).toHaveBeenCalledWith('/api/leaderboard?period=week');
  });

  it('loads the current user achievements', async () => {
    const payload = { karma: 0, stats: {}, badges: [] };
    const authFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));

    await expect(createFeedService(authFetch).fetchAchievements()).resolves.toEqual({ data: payload, error: null });
    expect(authFetch).toHaveBeenCalledWith('/api/achievements');
  });

  it('mutes, blocks and removes a follower with the matching method, and lists hidden writers', async () => {
    const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
    const authFetch = vi.fn()
      .mockResolvedValueOnce(ok({ userId: 4, muted: true }))
      .mockResolvedValueOnce(ok({ userId: 4, muted: false }))
      .mockResolvedValueOnce(ok({ userId: 4, blocked: true }))
      .mockResolvedValueOnce(ok({ userId: 4, blocked: false }))
      .mockResolvedValueOnce(ok({ userId: 6, following: false }))
      .mockResolvedValueOnce(ok({ muted: [], blocked: [] }));
    const service = createFeedService(authFetch);

    await expect(service.setWriterMuted(4, true)).resolves.toEqual({ data: { userId: 4, muted: true }, error: null });
    await service.setWriterMuted(4, false);
    await expect(service.setWriterBlocked(4, true)).resolves.toEqual({ data: { userId: 4, blocked: true }, error: null });
    await service.setWriterBlocked(4, false);
    await service.removeFollower(6);
    await expect(service.fetchHiddenWriters()).resolves.toEqual({ data: { muted: [], blocked: [] }, error: null });
    expect(authFetch.mock.calls).toEqual([
      ['/api/writers/4/mute', { method: 'PUT' }],
      ['/api/writers/4/mute', { method: 'DELETE' }],
      ['/api/writers/4/block', { method: 'PUT' }],
      ['/api/writers/4/block', { method: 'DELETE' }],
      ['/api/follows/followers/6', { method: 'DELETE' }],
      ['/api/writers/hidden'],
    ]);
  });

  it('approves a follow request and turns followers by approval on or off', async () => {
    const authFetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ userId: 6, following: true, requested: false }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ required: false, approved: 2 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Down' }), { status: 500 }));
    const service = createFeedService(authFetch);

    await expect(service.approveFollower(6)).resolves.toEqual({
      data: { userId: 6, following: true, requested: false },
      error: null,
    });
    await expect(service.setFollowApproval(false)).resolves.toEqual({ data: { required: false, approved: 2 }, error: null });
    await expect(service.approveFollower(7)).resolves.toEqual(expect.objectContaining({ data: null }));
    expect(authFetch.mock.calls).toEqual([
      ['/api/follows/followers/6', { method: 'PUT' }],
      ['/api/follows/approval', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{"required":false}' }],
      ['/api/follows/followers/7', { method: 'PUT' }],
    ]);
  });

  it('reports a refused block with its fallback key', async () => {
    const authFetch = vi.fn().mockRejectedValue(new Error('offline'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(createFeedService(authFetch).setWriterBlocked(4, true)).resolves.toEqual({ data: null, error: 'writerBlockError' });
  });

  it('reads and saves Share in the public feed', async () => {
    const authFetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ enabled: true, madePrivate: 0 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ enabled: false, madePrivate: 3 }), { status: 200 }));
    const service = createFeedService(authFetch);

    await expect(service.fetchFeedParticipation()).resolves.toEqual({ data: { enabled: true, madePrivate: 0 }, error: null });
    await expect(service.setFeedParticipation(false)).resolves.toEqual({ data: { enabled: false, madePrivate: 3 }, error: null });
    expect(authFetch.mock.calls).toEqual([
      ['/api/feed-participation'],
      ['/api/feed-participation', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{"enabled":false}' }],
    ]);
  });
});
