import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { toSummary, unreadCount, writerToMessage, type MockConversation } from './mockApp.routes.messages';
import { mockLimit } from './mockApp.app-settings';
import type { MockAppState } from './mockApp.shared';

/** The most other writers a new group's request may name (`CreateGroupDto`: the highest limit, less its creator). */
const MAX_OTHER_MEMBERS = 49;

/** The reader's group `id`, or null when it is not one of theirs or not a group. */
const groupOf = (state: MockAppState, id: number) =>
  state.messages.conversations.find((conversation) => conversation.id === id) ?? null;

/** `POST /api/conversations/groups`: a group with the reader's mutual followers and its first message. */
async function createGroup({ route, request, state }: RouteContext) {
  const posted = request.postDataJSON() as { memberIds?: number[]; name?: string | null; body?: unknown };
  const memberIds = posted.memberIds ?? [];
  const body = String(posted.body ?? '').trim();
  if (memberIds.length < 2 || memberIds.length > MAX_OTHER_MEMBERS || new Set(memberIds).size !== memberIds.length || !body) {
    await fulfillApiError(route, 400, 'VALIDATION_FAILED', ['memberIds must contain at least 2 elements']);
    return;
  }
  if (memberIds.length + 1 > mockLimit(state, 'groupMembers')) {
    await fulfillApiError(route, 409, 'GROUP_FULL', 'This group already has as many writers as it can hold');
    return;
  }
  const members = memberIds.map((id) => writerToMessage(state, id));
  if (members.some((member) => member === null)) {
    await fulfillApiError(route, 404, 'USER_NOT_FOUND', 'User not found');
    return;
  }
  const group: MockConversation = {
    id: state.messages.nextConversationId++,
    writer: null,
    group: {
      name: posted.name?.trim() || null,
      creatorId: state.user.id,
      members: members.filter((member) => member !== null).sort((left, right) => left.username.localeCompare(right.username)),
    },
    messages: [],
    lastReadMessageId: 0,
  };
  const id = state.messages.nextMessageId++;
  group.messages.push({ id, senderId: state.user.id, body, createdAt: new Date().toISOString() });
  group.lastReadMessageId = id;
  state.messages.conversations.push(group);
  await fulfillJson(route, toSummary(state, group), { status: 201 });
}

/**
 * Group conversations in the mock API: making one, and for one of the reader's groups renaming it and adding a
 * member (its creator only) and leaving it. The other members' sides are not modelled.
 */
export async function handleGroupRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  const method = request.method();
  if (pathname === '/api/conversations/groups' && method === 'POST') {
    await createGroup(context);
    return true;
  }
  const match = /^\/api\/conversations\/(\d+)(?:\/members\/(\d+)|\/(leave))?$/.exec(pathname);
  const wanted = (match?.[2] && method === 'PUT') || (match?.[3] && method === 'POST') || (match && !match[2] && !match[3] && method === 'PATCH');
  if (!match || !wanted) return false;
  const conversation = groupOf(state, Number(match[1]));
  if (!conversation) {
    await fulfillApiError(route, 404, 'CONVERSATION_NOT_FOUND', 'Conversation not found');
    return true;
  }
  const { group } = conversation;
  if (!group) {
    await fulfillApiError(route, 400, 'CONVERSATION_NOT_GROUP', 'This conversation is not a group');
    return true;
  }
  if (match[3]) {
    state.messages.conversations = state.messages.conversations.filter((candidate) => candidate !== conversation);
    await fulfillJson(route, { unreadCount: unreadCount(state) });
    return true;
  }
  if (group.creatorId !== state.user.id) {
    await fulfillApiError(route, 403, 'GROUP_CREATOR_ONLY', 'Only the writer who made this group can do this');
    return true;
  }
  if (match[2]) {
    const writer = writerToMessage(state, Number(match[2]));
    if (!writer) {
      await fulfillApiError(route, 404, 'USER_NOT_FOUND', 'User not found');
      return true;
    }
    if (!group.members.some((member) => member.id === writer.id)) {
      if (group.members.length + 1 >= mockLimit(state, 'groupMembers')) {
        await fulfillApiError(route, 409, 'GROUP_FULL', 'This group already has as many writers as it can hold');
        return true;
      }
      group.members = [...group.members, writer].sort((left, right) => left.username.localeCompare(right.username));
    }
  } else {
    const posted = request.postDataJSON() as { name?: string | null };
    group.name = posted.name?.trim() || null;
  }
  await fulfillJson(route, toSummary(state, conversation));
  return true;
}
