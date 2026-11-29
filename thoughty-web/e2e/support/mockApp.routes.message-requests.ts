import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { authorId, feedEligibleEntries } from './mockApp.social-shared';
import { toSummary, waitsForReader, writerToMessage, type MockConversation } from './mockApp.routes.messages';
import type { MockAppState } from './mockApp.shared';

/** A writer the reader may send a request to: one who takes them and has an entry in the feed, not blocked. */
function requestTarget(state: MockAppState, writerId: number) {
  if (!state.messages.acceptingWriterIds.includes(writerId)) return null;
  const entry = feedEligibleEntries(state).find((candidate) => authorId(candidate, state) === writerId);
  return entry ? { id: writerId, username: entry.authorUsername ?? `writer${writerId}`, avatarUrl: entry.authorAvatarUrl ?? null } : null;
}

const requestsList = (state: MockAppState) => ({
  conversations: state.messages.conversations
    .filter((conversation) => waitsForReader(conversation) && conversation.messages.length > 0)
    .sort((left, right) => (right.messages.at(-1)?.id ?? 0) - (left.messages.at(-1)?.id ?? 0))
    .map((conversation) => toSummary(state, conversation)),
});

/**
 * `POST /api/conversations/with/{userId}/messages`: a message in the conversation with a writer who follows the
 * reader back, otherwise a message request to a writer who takes them; one waiting answers 409, anyone else 404.
 */
async function handleWriteTo({ route, request, state }: RouteContext, writerId: number) {
  const body = String((request.postDataJSON() as { body?: unknown }).body ?? '').trim();
  if (!body || body.length > 2000) {
    await fulfillApiError(route, 400, 'VALIDATION_FAILED', ['body must be shorter than or equal to 2000 characters']);
    return;
  }
  let conversation = state.messages.conversations.find((candidate) => !candidate.group && candidate.writer?.id === writerId);
  if (conversation?.request?.status === 'pending' && conversation.request.sentByMe) {
    await fulfillApiError(route, 409, 'MESSAGE_REQUEST_PENDING', 'Your message request is waiting for this writer to accept it');
    return;
  }
  if (!conversation) {
    const mutual = writerToMessage(state, writerId);
    const writer = mutual ?? requestTarget(state, writerId);
    if (!writer) {
      await fulfillApiError(route, 404, 'USER_NOT_FOUND', 'User not found');
      return;
    }
    conversation = {
      id: state.messages.nextConversationId++,
      writer,
      messages: [],
      lastReadMessageId: 0,
      ...(mutual ? {} : { request: { sentByMe: true, status: 'pending' as const } }),
    };
    state.messages.conversations.push(conversation);
  } else if (waitsForReader(conversation)) {
    conversation.request = { sentByMe: false, status: 'accepted' };
  }
  const message = { id: state.messages.nextMessageId++, senderId: state.user.id, body, createdAt: new Date().toISOString() };
  conversation.messages.push(message);
  conversation.lastReadMessageId = message.id;
  await fulfillJson(route, toSummary(state, conversation), { status: 201 });
}

/** `POST /api/conversations/{id}/accept` and `…/decline`, for a request waiting for the reader. */
async function handleAnswer({ route, state }: RouteContext, conversation: MockConversation | undefined, answer: string) {
  if (!conversation || !waitsForReader(conversation)) {
    await fulfillApiError(route, 404, 'MESSAGE_REQUEST_NOT_FOUND', 'Message request not found');
    return;
  }
  if (answer === 'accept') {
    conversation.request = { sentByMe: false, status: 'accepted' };
    conversation.lastReadMessageId = conversation.messages.at(-1)?.id ?? 0;
    await fulfillJson(route, toSummary(state, conversation));
    return;
  }
  // Declined, it leaves the reader's side; the mock does not model the sender's
  state.messages.conversations = state.messages.conversations.filter((candidate) => candidate !== conversation);
  await fulfillJson(route, requestsList(state));
}

/** Message requests: the switch, the Requests list, writing to a writer, and accepting or declining a request. */
export async function handleMessageRequestRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  const method = request.method();
  if (pathname === '/api/conversations/requests' && method === 'GET') {
    await fulfillJson(route, requestsList(state));
    return true;
  }
  if (pathname === '/api/conversations/requests/setting' && (method === 'GET' || method === 'PUT')) {
    if (method === 'PUT') {
      const enabled = (request.postDataJSON() as { enabled?: unknown }).enabled;
      if (typeof enabled !== 'boolean') {
        await fulfillApiError(route, 400, 'VALIDATION_FAILED', ['enabled must be a boolean value']);
        return true;
      }
      state.messages.requestsEnabled = enabled;
    }
    await fulfillJson(route, { enabled: state.messages.requestsEnabled });
    return true;
  }
  const writing = /^\/api\/conversations\/with\/(\d+)\/messages$/.exec(pathname);
  if (writing && method === 'POST') {
    await handleWriteTo(context, Number(writing[1]));
    return true;
  }
  const answering = /^\/api\/conversations\/(\d+)\/(accept|decline)$/.exec(pathname);
  if (answering && method === 'POST') {
    const conversation = state.messages.conversations.find((candidate) => candidate.id === Number(answering[1]));
    await handleAnswer(context, conversation, answering[2]);
    return true;
  }
  return false;
}
