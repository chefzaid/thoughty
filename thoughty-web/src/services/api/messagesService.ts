import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

export type Conversation = components['schemas']['ConversationSummaryDto'];
export type ConversationList = components['schemas']['ConversationListDto'];
export type ConversationThread = components['schemas']['ConversationThreadDto'];
export type ChatMessage = components['schemas']['MessageDto'];
export type MessageSharedEntry = components['schemas']['MessageEntryDto'];
export type UnreadMessages = components['schemas']['UnreadMessagesDto'];
export type ConversationGroup = components['schemas']['ConversationGroupDto'];
export type NewGroup = components['schemas']['CreateGroupDto'];
export type MessageRequestSetting = components['schemas']['MessageRequestSettingDto'];

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * Messages between writers who follow each other, and in groups: the conversations, one conversation's messages,
 * sending, marking read, deleting for oneself, and making, renaming, growing and leaving a group; and message
 * requests: the switch, writing to any writer, and accepting or declining a request. Errors are translation keys,
 * or the API's coded reason.
 */
export const createMessagesService = (authFetch: AuthFetchFunction) => ({
  list(): Promise<ServiceResult<ConversationList>> {
    return requestJson(authFetch('/api/conversations'), 'messagesLoadError');
  },

  countUnread(): Promise<ServiceResult<UnreadMessages>> {
    return requestJson(authFetch('/api/conversations/unread'), 'messagesLoadError');
  },

  /** The conversation with a writer, made the first time. */
  open(userId: number): Promise<ServiceResult<Conversation>> {
    return requestJson(authFetch(`/api/conversations/with/${userId}`, { method: 'PUT' }), 'messagesOpenError');
  },

  /** The newest messages, or those before the message `before`. */
  thread(conversationId: number, before?: number): Promise<ServiceResult<ConversationThread>> {
    const url = before ? `/api/conversations/${conversationId}?before=${before}` : `/api/conversations/${conversationId}`;
    return requestJson(authFetch(url), 'messagesLoadError');
  },

  /** Sends a message, sharing one of the writer's public entries when `entryId` is given. */
  send(conversationId: number, body: string, entryId?: number): Promise<ServiceResult<ChatMessage>> {
    return requestJson(
      authFetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(entryId === undefined ? { body } : { body, entryId }),
      }),
      'messageSendError',
    );
  },

  markRead(conversationId: number): Promise<ServiceResult<UnreadMessages>> {
    return requestJson(authFetch(`/api/conversations/${conversationId}/read`, { method: 'PUT' }), 'messagesLoadError');
  },

  /** Deletes a message for the writer alone; answers what is left unread. */
  deleteMessage(conversationId: number, messageId: number): Promise<ServiceResult<UnreadMessages>> {
    return requestJson(
      authFetch(`/api/conversations/${conversationId}/messages/${messageId}`, { method: 'DELETE' }),
      'messageDeleteError',
    );
  },

  /** Deletes the conversation for the writer alone, until a new message brings it back; answers what is left unread. */
  deleteConversation(conversationId: number): Promise<ServiceResult<UnreadMessages>> {
    return requestJson(authFetch(`/api/conversations/${conversationId}`, { method: 'DELETE' }), 'conversationDeleteError');
  },

  /** Makes a group with its first message; answers it. */
  createGroup(group: NewGroup): Promise<ServiceResult<Conversation>> {
    return requestJson(
      authFetch('/api/conversations/groups', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(group) }),
      'groupCreateError',
    );
  },

  /** Names the group, or takes its name away with null. */
  renameGroup(conversationId: number, name: string | null): Promise<ServiceResult<Conversation>> {
    return requestJson(
      authFetch(`/api/conversations/${conversationId}`, { method: 'PATCH', headers: JSON_HEADERS, body: JSON.stringify({ name }) }),
      'groupRenameError',
    );
  },

  addGroupMember(conversationId: number, userId: number): Promise<ServiceResult<Conversation>> {
    return requestJson(authFetch(`/api/conversations/${conversationId}/members/${userId}`, { method: 'PUT' }), 'groupAddMemberError');
  },

  /** The message requests waiting for the writer, the most recent first. */
  requests(): Promise<ServiceResult<ConversationList>> {
    return requestJson(authFetch('/api/conversations/requests'), 'messageRequestsLoadError');
  },

  requestSetting(): Promise<ServiceResult<MessageRequestSetting>> {
    return requestJson(authFetch('/api/conversations/requests/setting'), 'messageRequestsSettingLoadError');
  },

  setRequestSetting(enabled: boolean): Promise<ServiceResult<MessageRequestSetting>> {
    return requestJson(
      authFetch('/api/conversations/requests/setting', { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify({ enabled }) }),
      'messageRequestsSettingSaveError',
    );
  },

  /** Writes to a writer: in the conversation while they follow each other, otherwise as a message request. */
  writeTo(userId: number, body: string): Promise<ServiceResult<Conversation>> {
    return requestJson(
      authFetch(`/api/conversations/with/${userId}/messages`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ body }) }),
      'messageSendError',
    );
  },

  acceptRequest(conversationId: number): Promise<ServiceResult<Conversation>> {
    return requestJson(authFetch(`/api/conversations/${conversationId}/accept`, { method: 'POST' }), 'messageRequestActionError');
  },

  /** Declines a request; answers the requests still waiting. */
  declineRequest(conversationId: number): Promise<ServiceResult<ConversationList>> {
    return requestJson(authFetch(`/api/conversations/${conversationId}/decline`, { method: 'POST' }), 'messageRequestActionError');
  },

  /** Leaves the group; answers what is left unread. */
  leaveGroup(conversationId: number): Promise<ServiceResult<UnreadMessages>> {
    return requestJson(authFetch(`/api/conversations/${conversationId}/leave`, { method: 'POST' }), 'groupLeaveError');
  },
});

export type MessagesService = ReturnType<typeof createMessagesService>;
