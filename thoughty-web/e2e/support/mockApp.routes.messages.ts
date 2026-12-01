import type { components } from '../../src/generated/openapi';

import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { entryReaderIds } from './mockApp.routes.audiences';
import type { MockAppState } from './mockApp.shared';
import { ownEntry } from './mockApp.social-shared';
import { mockLimit } from './mockApp.app-settings';

type ConversationWriter = components['schemas']['ConversationWriterDto'];

interface MockMessage {
  id: number;
  senderId: number;
  body: string;
  createdAt: string;
  /** The sender's public entry the message shares. */
  entryId?: number;
}

/** A group in the mock: its name, who made it while still in it, and the other members. */
export interface MockGroup {
  name: string | null;
  creatorId: number | null;
  members: ConversationWriter[];
  /** Members who left, whose messages stay under their name. */
  formerMembers?: ConversationWriter[];
}

/**
 * A seeded conversation: who with (one writer, or a group), its messages oldest first, and the newest one the
 * reader has read.
 */
export interface MockConversation {
  id: number;
  writer: ConversationWriter | null;
  group?: MockGroup;
  messages: MockMessage[];
  lastReadMessageId: number;
  /** Begun as a message request: who sent it and where it stands (declined ones leave the reader's state). */
  request?: { sentByMe: boolean; status: 'pending' | 'accepted' };
}

export interface MockMessageRequestOptions {
  enabled?: boolean;
  /** The writers who accept message requests and share publicly, so the reader may send them one. */
  acceptingWriterIds?: number[];
}

/** Messages in the mock API: the reader's conversations, the ids the next ones take, and when the bell was opened. */
export interface MockMessagesState {
  conversations: MockConversation[];
  nextConversationId: number;
  nextMessageId: number;
  notificationsReadAt: string | null;
  requestsEnabled: boolean;
  acceptingWriterIds: number[];
}

export function createMockMessagesState(
  conversations: MockConversation[] = [],
  requests: MockMessageRequestOptions = {},
): MockMessagesState {
  const copies = conversations.map((conversation) => ({ ...conversation, messages: [...conversation.messages] }));
  const messageIds = copies.flatMap((conversation) => conversation.messages.map((message) => message.id));
  return {
    conversations: copies,
    nextConversationId: Math.max(0, ...copies.map((conversation) => conversation.id)) + 1,
    nextMessageId: Math.max(0, ...messageIds) + 1,
    notificationsReadAt: null,
    requestsEnabled: requests.enabled ?? false,
    acceptingWriterIds: [...(requests.acceptingWriterIds ?? [])],
  };
}

/** A message request sent to the reader, waiting in their Requests: no unread count, no notification. */
export const waitsForReader = (conversation: MockConversation) =>
  conversation.request?.status === 'pending' && !conversation.request.sentByMe;

const PAGE_SIZE = 50;
/** How many writers a group holds, its creator included, as the API allows. */

/** The writers the reader follows who follow them back, as `GET /api/follows` lists them. */
export function writerToMessage(state: MockAppState, id: number): ConversationWriter | null {
  const follower = state.writers.followers.find((writer) => writer.id === id);
  return follower && state.followedUserIds.includes(id)
    ? { id: follower.id, username: follower.username, avatarUrl: follower.avatarUrl }
    : null;
}

/** The entry `entryId` while it is in the feed (public or shared with selected people): the one a message shares. */
function publicEntry(state: MockAppState, entryId: number | undefined) {
  const entry = state.entries.find((candidate) => candidate.id === entryId);
  return entry && (entry.visibility === 'public' || entry.visibility === 'selected') && !entry.is_archived ? entry : null;
}

/** Who wrote a message: the reader, the other writer, or a member of the group now or before. */
function senderOf(state: MockAppState, conversation: MockConversation, senderId: number): ConversationWriter {
  if (senderId === state.user.id) return { id: state.user.id, username: state.user.username, avatarUrl: null };
  const known = [conversation.writer, ...(conversation.group?.members ?? []), ...(conversation.group?.formerMembers ?? [])];
  return known.find((writer) => writer?.id === senderId) ?? { id: senderId, username: `writer${senderId}`, avatarUrl: null };
}

const toMessage = (state: MockAppState, conversation: MockConversation, { entryId, ...message }: MockMessage) => {
  const entry = publicEntry(state, entryId);
  return {
    ...message,
    conversationId: conversation.id,
    sender: senderOf(state, conversation, message.senderId),
    mine: message.senderId === state.user.id,
    entry: entry ? { id: entry.id, date: entry.date, index: entry.index, title: entry.title ?? null } : null,
    entryUnavailable: entryId !== undefined && !entry,
  };
};

const unreadIn = (state: MockAppState, conversation: MockConversation) =>
  waitsForReader(conversation) ? 0 : conversation.messages.filter((message) => message.senderId !== state.user.id && message.id > conversation.lastReadMessageId).length;

/** In a group always; one-to-one while they follow each other or once a request is accepted, never while it waits. */
function canWriteIn(state: MockAppState, conversation: MockConversation): boolean {
  if (conversation.group !== undefined || conversation.request?.status === 'accepted') return true;
  if (conversation.request) return false;
  return conversation.writer !== null && writerToMessage(state, conversation.writer.id) !== null;
}

export function toSummary(state: MockAppState, conversation: MockConversation) {
  const last = conversation.messages.at(-1);
  const { group } = conversation;
  return {
    id: conversation.id,
    writer: conversation.writer,
    group: group
      ? {
          name: group.name,
          creatorId: group.creatorId,
          isCreator: group.creatorId === state.user.id,
          canAddMembers: group.creatorId === state.user.id && group.members.length + 1 < mockLimit(state, 'groupMembers'),
          members: group.members,
        }
      : null,
    lastMessage: last ? toMessage(state, conversation, last) : null,
    unreadCount: unreadIn(state, conversation),
    request: conversation.request?.status === 'pending' ? { sentByMe: conversation.request.sentByMe } : null,
    canWrite: canWriteIn(state, conversation),
  };
}

export const unreadCount = (state: MockAppState) =>
  state.messages.conversations.reduce((count, conversation) => count + unreadIn(state, conversation), 0);

/**
 * The bell's message notifications, as the API reads them: one per conversation with unread messages, dated by
 * the newest, new when it came after the bell was last opened.
 */
export function messageNotifications(state: MockAppState): components['schemas']['NotificationDto'][] {
  return state.messages.conversations.flatMap((conversation) => {
    if (waitsForReader(conversation)) return [];
    const unread = conversation.messages.filter((message) => message.senderId !== state.user.id && message.id > conversation.lastReadMessageId);
    const newest = unread.at(-1);
    if (!newest) return [];
    const readAt = state.messages.notificationsReadAt;
    const { group } = conversation;
    return [{
      id: `message:${conversation.id}`,
      type: 'message' as const,
      createdAt: newest.createdAt,
      unread: readAt === null || newest.createdAt > readAt,
      actor: senderOf(state, conversation, newest.senderId),
      entry: null,
      comment: null,
      moderation: null, aiAccess: null, diary: null,
      conversation: {
        id: conversation.id,
        messageCount: unread.length,
        excerpt: newest.body.slice(0, 140),
        group: group ? { name: group.name, memberNames: group.members.map((member) => member.username) } : null,
      },
    }];
  });
}

/**
 * Deleting for the reader alone: `DELETE …/messages/{messageId}` takes one message out of what the reader has,
 * `DELETE /api/conversations/{id}` every message so far (read, so nothing of it stays unread), until a new one
 * comes. The mock keeps only the reader's side, so the other writer's copy is not modelled.
 */
async function handleDeletion({ route, request, state }: RouteContext, conversation: MockConversation, messageId: number | null) {
  if (request.method() !== 'DELETE') return false;
  if (messageId === null) {
    conversation.lastReadMessageId = Math.max(conversation.lastReadMessageId, conversation.messages.at(-1)?.id ?? 0);
    conversation.messages = [];
  } else {
    const index = conversation.messages.findIndex((message) => message.id === messageId);
    if (index < 0) {
      await fulfillApiError(route, 404, 'MESSAGE_NOT_FOUND', 'Message not found');
      return true;
    }
    conversation.messages.splice(index, 1);
  }
  await fulfillJson(route, { unreadCount: unreadCount(state) });
  return true;
}

/**
 * `GET` and `DELETE /api/conversations/{id}`, `POST …/messages`, `DELETE …/messages/{messageId}` and `PUT …/read`
 * for one of the reader's conversations.
 */
async function handleConversationRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, searchParams, state } = context;
  const match = /^\/api\/conversations\/(\d+)(\/messages(?:\/(\d+))?|\/read)?$/.exec(pathname);
  if (!match) return false;
  const conversation = state.messages.conversations.find((candidate) => candidate.id === Number(match[1]));
  const method = request.method();
  if (!conversation) {
    await fulfillApiError(route, 404, 'CONVERSATION_NOT_FOUND', 'Conversation not found');
    return true;
  }
  if (!match[2] || match[3]) {
    const deleted = await handleDeletion(context, conversation, match[3] ? Number(match[3]) : null);
    if (deleted) return true;
  }
  if (!match[2] && method === 'GET') {
    const before = Number(searchParams.get('before') ?? Number.POSITIVE_INFINITY);
    const older = conversation.messages.filter((message) => message.id < before);
    const page = older.slice(-PAGE_SIZE);
    await fulfillJson(route, {
      conversation: toSummary(state, conversation),
      messages: page.map((message) => toMessage(state, conversation, message)),
      hasMore: older.length > page.length,
    });
    return true;
  }
  if (match[2] === '/messages' && method === 'POST') {
    const posted = request.postDataJSON() as { body?: unknown; entryId?: number };
    const body = String(posted.body ?? '').trim();
    if (!toSummary(state, conversation).canWrite) {
      await fulfillApiError(route, 403, 'CONVERSATION_READ_ONLY', 'You can write only to a writer who follows you and whom you follow');
      return true;
    }
    if (!body || body.length > 2000) {
      await fulfillApiError(route, 400, 'VALIDATION_FAILED', ['body must be shorter than or equal to 2000 characters']);
      return true;
    }
    if (posted.entryId !== undefined) {
      const own = ownEntry(state, posted.entryId);
      if (!own) {
        await fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found');
        return true;
      }
      if (!publicEntry(state, own.id)) {
        await fulfillApiError(route, 400, 'MESSAGE_ENTRY_NOT_PUBLIC', 'Only a public entry can be shared in a message');
        return true;
      }
      // One shared with selected people goes only to writers it is shared with
      const readers = entryReaderIds(own, state);
      const reached = [conversation.writer?.id, ...(conversation.group?.members ?? []).map((member) => member.id)];
      if (own.visibility === 'selected' && reached.some((id) => id !== undefined && !readers.includes(id))) {
        await fulfillApiError(route, 400, 'MESSAGE_ENTRY_NOT_SHARED', 'This entry is not shared with everyone this message would reach');
        return true;
      }
    }
    const message = {
      id: state.messages.nextMessageId++,
      senderId: state.user.id,
      body,
      createdAt: new Date().toISOString(),
      ...(posted.entryId === undefined ? {} : { entryId: posted.entryId }),
    };
    conversation.messages.push(message);
    conversation.lastReadMessageId = message.id;
    await fulfillJson(route, toMessage(state, conversation, message), { status: 201 });
    return true;
  }
  if (match[2] === '/read' && method === 'PUT') {
    conversation.lastReadMessageId = conversation.messages.at(-1)?.id ?? 0;
    await fulfillJson(route, { unreadCount: unreadCount(state) });
    return true;
  }
  return false;
}

/** Messages between the reader and the writers they follow who follow them back, and in groups. */
export async function handleMessageRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  if (pathname === '/api/conversations' && request.method() === 'GET') {
    const conversations = state.messages.conversations
      .filter((conversation) => conversation.messages.length > 0 && !waitsForReader(conversation))
      .sort((left, right) => (right.messages.at(-1)?.id ?? 0) - (left.messages.at(-1)?.id ?? 0));
    await fulfillJson(route, { conversations: conversations.map((conversation) => toSummary(state, conversation)) });
    return true;
  }
  if (pathname === '/api/conversations/unread' && request.method() === 'GET') {
    await fulfillJson(route, { unreadCount: unreadCount(state) });
    return true;
  }
  const opening = /^\/api\/conversations\/with\/(\d+)$/.exec(pathname);
  if (opening && request.method() === 'PUT') {
    const writer = writerToMessage(state, Number(opening[1]));
    if (!writer) {
      await fulfillApiError(route, 404, 'USER_NOT_FOUND', 'User not found');
      return true;
    }
    let conversation = state.messages.conversations.find((candidate) => candidate.writer?.id === writer.id);
    if (!conversation) {
      conversation = { id: state.messages.nextConversationId++, writer, messages: [], lastReadMessageId: 0 };
      state.messages.conversations.push(conversation);
    }
    await fulfillJson(route, toSummary(state, conversation));
    return true;
  }
  return handleConversationRoutes(context);
}
