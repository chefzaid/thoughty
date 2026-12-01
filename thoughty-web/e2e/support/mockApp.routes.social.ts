import { fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockEntry } from './mockApp.shared';
import { handleCommentRoutes, visibleComments } from './mockApp.routes.comments';
import { authorId, feedEligibleEntries, likeState, ownEntries, setLiked } from './mockApp.social-shared';
import { handleWriterControlRoutes } from './mockApp.routes.writer-controls';
import { handleNotificationRoutes } from './mockApp.routes.notifications';
import { handleMessageRoutes } from './mockApp.routes.messages';
import { handleMessageRequestRoutes } from './mockApp.routes.message-requests';
import { handleGroupRoutes } from './mockApp.routes.groups';
import { sharedAiChats } from './mockApp.routes.shared-ai-chats';
import {
  authorFollowFields,
  followWriter,
  handleFollowApprovalRoutes,
  isTeaser,
  toTeaser,
  unfollowWriter,
} from './mockApp.routes.follow-approval';
import {
  carriesFollowedTopic,
  carriesTopic,
  followedTopicsResponse,
  handleTopicFollowRoutes,
  matchesFeedSearch,
} from './mockApp.routes.topics';

async function handlePublicFeedRoute({ route, request, pathname, searchParams, state }: RouteContext): Promise<boolean> {
  if (pathname !== '/api/entries/feed' || request.method() !== 'GET') {
    return false;
  }

  const scope = searchParams.get('scope') || 'community';
  const page = Math.max(1, Number(searchParams.get('page') || '1'));
  const limit = Math.min(20, Math.max(1, Number(searchParams.get('limit') || '10')));
  const tag = searchParams.get('tag');
  const search = searchParams.get('search');
  const inScope = (entry: MockEntry) => {
    const id = authorId(entry, state);
    if (scope === 'mine') return id === state.user.id;
    if (scope === 'following') {
      return state.followedUserIds.includes(id) || (id !== state.user.id && carriesFollowedTopic(entry, state));
    }
    if (scope === 'saved') return id !== state.user.id && state.savedEntryIds.includes(entry.id);
    return id !== state.user.id;
  };
  // Muting keeps a writer out of the stream tabs; the Saved list keeps what the reader chose
  const unmuted = (entry: MockEntry) => !['community', 'following'].includes(scope)
    || !state.writers.muted.includes(authorId(entry, state));
  // The Saved list goes by when each entry was saved, the newest first; the rest by when it was written
  const savedOrder = (entry: MockEntry) => state.savedEntryIds.indexOf(entry.id);
  // One entry asked for by its id (where a notification leads) is shown whichever tab it would be in
  const entryId = Number(searchParams.get('entry'));
  const eligibleEntries = feedEligibleEntries(state)
    .filter((entry) => (entryId ? entry.id === entryId : inScope(entry) && unmuted(entry)))
    .filter((entry) => !tag || carriesTopic(entry, tag))
    .filter((entry) => !search || matchesFeedSearch(entry, search))
    // A teaser has no text or tags to show, so a topic or a search never lists one (nor a followed topic)
    .filter((entry) => !isTeaser(entry, state) || (!tag && !search && (scope !== 'following' || state.followedUserIds.includes(authorId(entry, state)))))
    .sort((left, right) => {
      if (scope === 'saved') return savedOrder(left) - savedOrder(right);
      const dateComparison = (right.createdAt || right.date).localeCompare(left.createdAt || left.date);
      return dateComparison || right.id - left.id;
    });
  const startIndex = (page - 1) * limit;
  const entries = eligibleEntries.slice(startIndex, startIndex + limit);
  const totalPages = Math.ceil(eligibleEntries.length / limit);

  await fulfillJson(route, {
    entries: entries.map((entry) => ({ entry, shown: {
      id: entry.id,
      date: entry.date,
      index: entry.index,
      title: entry.title ?? null,
      timeOfDay: entry.time_of_day ?? null,
      tags: entry.tags,
      content: entry.content,
      format: entry.format || 'plain',
      createdAt: entry.createdAt || `${entry.date}T12:00:00.000Z`,
      commentCount: visibleComments(state, entry).length,
      ...likeState(entry.likeCount, state.likedEntryIds, entry.id),
      saved: state.savedEntryIds.includes(entry.id),
      // A teaser tells nothing of a chat shared under it
      aiChatShared: !isTeaser(entry, state) && sharedAiChats(state).has(entry.id),
      visibility: entry.visibility === 'selected' ? 'selected' as const : 'public' as const,
      locked: false,
      author: {
        id: authorId(entry, state),
        username: entry.authorUsername || state.user.username,
        avatarUrl: entry.authorAvatarUrl ?? null,
        ...authorFollowFields(authorId(entry, state), state),
      },
    } })).map(({ entry, shown }) => (isTeaser(entry, state) ? toTeaser(shown) : shown)),
    total: eligibleEntries.length,
    page,
    totalPages,
    hasMore: page < totalPages,
  });
  return true;
}

async function handleFollowRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  if (pathname === '/api/follows' && request.method() === 'GET') {
    const authors = new Map(state.entries.map((entry) => [authorId(entry, state), entry]));
    await fulfillJson(route, {
      following: state.followedUserIds
        .map((id) => ({
          id,
          username: authors.get(id)?.authorUsername || `user${id}`,
          avatarUrl: authors.get(id)?.authorAvatarUrl ?? null,
          followedAt: '2026-07-01T12:00:00.000Z',
        }))
        .sort((left, right) => left.username.localeCompare(right.username)),
      requested: state.followApproval.requestedUserIds.map((id) => ({
        id,
        username: authors.get(id)?.authorUsername || `user${id}`,
        avatarUrl: authors.get(id)?.authorAvatarUrl ?? null,
        followedAt: '2026-07-02T12:00:00.000Z',
      })),
      topics: followedTopicsResponse(state),
      followers: state.writers.followers,
      followerCount: state.followerCount,
      requests: state.followApproval.requests,
      approvalRequired: state.followApproval.required,
    });
    return true;
  }

  const followMatch = /^\/api\/follows\/(\d+)$/.exec(pathname);
  if (!followMatch) {
    return false;
  }

  const userId = Number(followMatch[1]);
  if (request.method() === 'PUT') {
    const isPublicAuthor = feedEligibleEntries(state).some((entry) => authorId(entry, state) === userId);
    if (userId === state.user.id || !isPublicAuthor) {
      await fulfillJson(route, { message: 'User not found', statusCode: 404 }, { status: 404 });
      return true;
    }
    await fulfillJson(route, followWriter(state, userId));
    return true;
  }
  if (request.method() === 'DELETE') {
    await fulfillJson(route, unfollowWriter(state, userId));
    return true;
  }
  return false;
}

async function handleLikeRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const match = /^\/api\/entries\/(\d+)(?:\/comments\/(\d+))?\/like$/.exec(pathname);
  if (!match || !['PUT', 'DELETE'].includes(request.method())) {
    return false;
  }

  const like = request.method() === 'PUT';
  const entry = feedEligibleEntries(state).find((candidate) => candidate.id === Number(match[1]));
  const comment = match[2] ? state.comments.find((candidate) => candidate.id === Number(match[2])) : undefined;
  if (!entry || (match[2] && comment?.entryId !== entry.id)) {
    await fulfillJson(route, { message: 'Not found', statusCode: 404 }, { status: 404 });
    return true;
  }
  const ownerId = comment ? comment.userId : authorId(entry, state);
  if (like && ownerId === state.user.id) {
    await fulfillJson(route, { message: 'You cannot like your own content', statusCode: 400 }, { status: 400 });
    return true;
  }

  if (comment) {
    state.likedCommentIds = setLiked(state.likedCommentIds, comment.id, like);
    await fulfillJson(route, likeState(comment.likeCount, state.likedCommentIds, comment.id));
  } else {
    state.likedEntryIds = setLiked(state.likedEntryIds, entry.id, like);
    await fulfillJson(route, likeState(entry.likeCount, state.likedEntryIds, entry.id));
  }
  return true;
}

async function handleSaveRoute({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const match = /^\/api\/entries\/(\d+)\/save$/.exec(pathname);
  if (!match || !['PUT', 'DELETE'].includes(request.method())) {
    return false;
  }

  const save = request.method() === 'PUT';
  const entry = feedEligibleEntries(state).find((candidate) => candidate.id === Number(match[1]));
  if (!entry) {
    await fulfillJson(route, { message: 'Entry not found', statusCode: 404, code: 'ENTRY_NOT_FOUND' }, { status: 404 });
    return true;
  }
  if (save && authorId(entry, state) === state.user.id) {
    await fulfillJson(route, { message: 'You cannot save your own entry', statusCode: 400, code: 'SOCIAL_CANNOT_SAVE_OWN_ENTRY' }, { status: 400 });
    return true;
  }
  state.savedEntryIds = state.savedEntryIds.filter((id) => id !== entry.id);
  if (save) state.savedEntryIds.unshift(entry.id);
  await fulfillJson(route, { saved: save });
  return true;
}

async function handleLeaderboardRoute({ route, request, pathname, searchParams, state }: RouteContext): Promise<boolean> {
  if (pathname !== '/api/leaderboard' || request.method() !== 'GET') {
    return false;
  }

  const period = searchParams.get('period') || 'month';
  // The mock ignores the period window: every eligible entry counts, so tests control rankings through fixtures.
  // Public entries alone count, as in the API: one shared with selected people never ranks
  const entries = feedEligibleEntries(state).filter((entry) => entry.visibility === 'public');
  const author = (entry: MockEntry) => ({
    id: authorId(entry, state),
    username: entry.authorUsername || state.user.username,
    avatarUrl: entry.authorAvatarUrl ?? null,
  });
  const rankEntries = (count: (entry: MockEntry) => number) => entries
    .map((entry) => ({ entry, count: count(entry) }))
    .filter(({ count: value }) => value > 0)
    .sort((left, right) => right.count - left.count)
    .map(({ entry, count: value }) => ({ id: entry.id, date: entry.date, excerpt: entry.content, author: author(entry), count: value }));
  const authors = new Map<number, { author: ReturnType<typeof author>; publicEntries: number }>();
  for (const entry of entries) {
    const current = authors.get(authorId(entry, state)) ?? { author: author(entry), publicEntries: 0 };
    authors.set(current.author.id, { ...current, publicEntries: current.publicEntries + 1 });
  }

  await fulfillJson(route, {
    period,
    mostActiveAuthors: [...authors.values()].sort((left, right) => right.publicEntries - left.publicEntries),
    mostLikedEntries: rankEntries((entry) => likeState(entry.likeCount, state.likedEntryIds, entry.id).likeCount),
    mostCommentedEntries: rankEntries((entry) => state.comments
      .filter((comment) => comment.entryId === entry.id && comment.userId !== authorId(entry, state) && !comment.hidden).length),
  });
  return true;
}

const MOCK_BADGES = [
  { id: 'first-public-entry', metric: 'publicEntries', threshold: 1 },
  { id: 'hundred-entries', metric: 'totalEntries', threshold: 100 },
  { id: 'week-streak', metric: 'longestStreak', threshold: 7 },
  { id: 'well-liked', metric: 'likesReceived', threshold: 10 },
  { id: 'connector', metric: 'followers', threshold: 10 },
] as const;

function longestStreak(dates: string[]) {
  const days = [...new Set(dates)].map((date) => Date.parse(`${date}T00:00:00Z`) / 86_400_000).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  days.forEach((day, index) => {
    run = index > 0 && day - days[index - 1] === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

async function handleAchievementsRoute({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  if (pathname !== '/api/achievements' || request.method() !== 'GET') {
    return false;
  }

  const own = ownEntries(state);
  const ownPublicIds = new Set(feedEligibleEntries(state).filter((entry) => own.includes(entry)).map((entry) => entry.id));
  const stats = {
    publicEntries: ownPublicIds.size,
    totalEntries: own.length,
    longestStreak: longestStreak(own.map((entry) => entry.date)),
    likesReceived: own.reduce((sum, entry) => sum + (entry.likeCount ?? 0), 0)
      + state.comments.filter((comment) => comment.userId === state.user.id).reduce((sum, comment) => sum + (comment.likeCount ?? 0), 0),
    commentsReceived: state.comments
      .filter((comment) => ownPublicIds.has(comment.entryId) && comment.userId !== state.user.id && !comment.hidden).length,
    commentsWritten: state.comments.filter((comment) => comment.userId === state.user.id).length,
    followers: state.followerCount,
  };

  await fulfillJson(route, {
    karma: stats.likesReceived + stats.commentsReceived + stats.followers,
    stats,
    badges: MOCK_BADGES.map((badge) => ({
      ...badge,
      progress: Math.min(stats[badge.metric], badge.threshold),
      earned: stats[badge.metric] >= badge.threshold,
    })),
  });
  return true;
}

export async function handleSocialRoutes(context: RouteContext): Promise<boolean> {
  return (await handlePublicFeedRoute(context))
    || (await handleAchievementsRoute(context))
    || (await handleLeaderboardRoute(context))
    || (await handleTopicFollowRoutes(context))
    || (await handleFollowApprovalRoutes(context))
    || (await handleWriterControlRoutes(context))
    || (await handleNotificationRoutes(context))
    || (await handleGroupRoutes(context))
    || (await handleMessageRequestRoutes(context))
    || (await handleMessageRoutes(context))
    || (await handleFollowRoutes(context))
    || (await handleLikeRoutes(context))
    || (await handleSaveRoute(context))
    || handleCommentRoutes(context);
}
