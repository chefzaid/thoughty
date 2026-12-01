import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockAppState } from './mockApp.shared';
import { authorId, feedEligibleEntries, ownEntry } from './mockApp.social-shared';
import { isTeaser } from './mockApp.routes.follow-approval';

type ChatMessage = components['schemas']['ChatMessageDto'];
type SharedAiChatComment = components['schemas']['SharedAiChatCommentDto'];
type CommentPolicy = components['schemas']['SharedAiChatDto']['commentPolicy'];

/** An AI chat shared under an entry: its copy, its likes by others and the reader's, and its comments. */
export interface MockSharedAiChat {
  sharedAt: string;
  messages: ChatMessage[];
  /** Likes by other readers than the signed-in one. */
  otherLikes: number;
  liked: boolean;
  comments: SharedAiChatComment[];
  commentPolicy: CommentPolicy;
}

/** The chat the mock's `GET /api/ai/history/:id` answers, and what `POST /api/ai/chat` added to it since. */
const SAVED_HISTORY: ChatMessage[] = [{ role: 'assistant', content: 'Previously saved reflection prompt.' }];
const CHAT_REPLY = 'This entry reflects a thoughtful focus on the day.';

const chatsByState = new WeakMap<MockAppState, Map<number, MockSharedAiChat>>();

/** The AI chats shared under entries in this mock app, by entry id. */
export function sharedAiChats(state: MockAppState): Map<number, MockSharedAiChat> {
  let chats = chatsByState.get(state);
  if (!chats) {
    chats = new Map();
    chatsByState.set(state, chats);
  }
  return chats;
}

/** A spec shares the AI chat of an entry (anyone's) before the page opens. */
export function seedSharedAiChat(state: MockAppState, entryId: number, chat: Partial<MockSharedAiChat> = {}): MockSharedAiChat {
  const seeded: MockSharedAiChat = {
    sharedAt: '2026-11-30T09:00:00.000Z',
    messages: [
      { role: 'user', content: 'Why do I keep walking at night?' },
      { role: 'assistant', content: 'Perhaps the quiet lets you hear your own thoughts.' },
    ],
    otherLikes: 0,
    liked: false,
    comments: [],
    commentPolicy: 'everyone',
    ...chat,
  };
  sharedAiChats(state).set(entryId, seeded);
  return seeded;
}

/** The writer's chat with the AI about an entry as the server keeps it: the saved one, and the last exchange sent. */
function currentHistory(state: MockAppState, entryId: number): ChatMessage[] {
  const sent = state.lastAiChatPayload as { entryId?: number; messages?: ChatMessage[] } | null;
  return sent?.entryId === entryId && sent.messages ? [...sent.messages, { role: 'assistant', content: CHAT_REPLY }] : SAVED_HISTORY;
}

function shareState(state: MockAppState, entryId: number, visibility: string | undefined) {
  const chat = sharedAiChats(state).get(entryId);
  return {
    entryId,
    sharedAt: chat?.sharedAt ?? null,
    messageCount: chat?.messages.length ?? 0,
    upToDate: chat ? JSON.stringify(chat.messages) === JSON.stringify(currentHistory(state, entryId)) : false,
    entryShared: (visibility ?? 'private') !== 'private',
  };
}

/** `GET|PUT|DELETE /api/ai/chat/:entryId/share`: the writer's own entry, shared, with a chat on the server. */
async function handleWriterRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const match = /^\/api\/ai\/chat\/(\d+)\/share$/.exec(pathname);
  if (!match) return false;
  const entryId = Number(match[1]);
  const entry = ownEntry(state, entryId);
  if (!entry) {
    await fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found');
    return true;
  }
  if (request.method() === 'PUT') {
    if ((entry.visibility ?? 'private') === 'private') {
      await fulfillApiError(route, 400, 'AI_CHAT_ENTRY_PRIVATE', 'Only the AI chat of a public entry, or of one shared with selected people, can be shared');
      return true;
    }
    const kept = sharedAiChats(state).get(entryId);
    const messages = currentHistory(state, entryId);
    if (kept) Object.assign(kept, { messages, sharedAt: new Date().toISOString() });
    else seedSharedAiChat(state, entryId, { messages, sharedAt: new Date().toISOString() });
  } else if (request.method() === 'DELETE') {
    sharedAiChats(state).delete(entryId);
  }
  await fulfillJson(route, shareState(state, entryId, entry.visibility));
  return true;
}

function toSharedChat(state: MockAppState, entryId: number, chat: MockSharedAiChat, author: { id: number; username: string; avatarUrl: string | null }) {
  const own = author.id === state.user.id;
  return {
    entryId,
    sharedAt: chat.sharedAt,
    messages: chat.messages,
    author,
    likeCount: chat.otherLikes + (chat.liked ? 1 : 0),
    liked: chat.liked,
    comments: chat.comments,
    commentTotal: chat.comments.length,
    commentPolicy: chat.commentPolicy,
    canComment: chat.commentPolicy === 'everyone' || (chat.commentPolicy === 'followers' && (own || state.followedUserIds.includes(author.id))),
  };
}

/**
 * `/api/entries/:entryId/ai-chat`, its like and its comments: only for an entry the feed shows the reader (anything
 * else is not found, a teaser `403`), with a chat shared under it (`404 AI_CHAT_NOT_SHARED`).
 */
async function handleReaderRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const match = /^\/api\/entries\/(\d+)\/ai-chat(\/like|\/comments(?:\/(\d+))?)?$/.exec(pathname);
  if (!match) return false;
  const entryId = Number(match[1]);
  const entry = feedEligibleEntries(state).find((candidate) => candidate.id === entryId);
  const chat = sharedAiChats(state).get(entryId);
  if (!entry) {
    await fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found');
    return true;
  }
  if (isTeaser(entry, state)) {
    await fulfillApiError(route, 403, 'FOLLOW_APPROVAL_REQUIRED', 'Only the followers its writer approved can read this entry');
    return true;
  }
  if (!chat) {
    await fulfillApiError(route, 404, 'AI_CHAT_NOT_SHARED', 'This AI chat is not shared');
    return true;
  }
  const author = { id: authorId(entry, state), username: entry.authorUsername || state.user.username, avatarUrl: entry.authorAvatarUrl ?? null };
  const [, , action, commentId] = match;
  if (action === '/like') {
    if (request.method() === 'PUT' && author.id === state.user.id) {
      await fulfillApiError(route, 400, 'SOCIAL_CANNOT_LIKE_OWN_AI_CHAT', 'You cannot like your own AI chat');
      return true;
    }
    chat.liked = request.method() === 'PUT';
    await fulfillJson(route, { liked: chat.liked, likeCount: chat.otherLikes + (chat.liked ? 1 : 0) });
  } else if (action === '/comments' && request.method() === 'POST') {
    const content = String((request.postDataJSON() as { content?: string }).content ?? '').trim();
    const comment: SharedAiChatComment = {
      id: Math.max(0, ...chat.comments.map((candidate) => candidate.id)) + 1,
      content,
      createdAt: new Date().toISOString(),
      author: { id: state.user.id, username: state.user.username, avatarUrl: null },
      canDelete: true,
    };
    chat.comments.push(comment);
    await fulfillJson(route, comment, { status: 201 });
  } else if (action?.startsWith('/comments/') && request.method() === 'DELETE') {
    chat.comments = chat.comments.filter((candidate) => candidate.id !== Number(commentId));
    await fulfillJson(route, { id: Number(commentId), deleted: true });
  } else {
    await fulfillJson(route, toSharedChat(state, entryId, chat, author));
  }
  return true;
}

/** The writer's share of an entry's AI chat, and what readers do with it. */
export async function handleSharedAiChatRoutes(context: RouteContext): Promise<boolean> {
  return (await handleWriterRoutes(context)) || handleReaderRoutes(context);
}
