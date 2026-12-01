import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

export type SharedAiChatState = components['schemas']['SharedAiChatStateDto'];
export type SharedAiChat = components['schemas']['SharedAiChatDto'];
export type SharedAiChatComment = components['schemas']['SharedAiChatCommentDto'];
type LikeState = components['schemas']['LikeStateDto'];
type CommentDeleted = components['schemas']['SharedAiChatCommentDeletedDto'];

/**
 * An entry's AI chat shared under it: the writer shares it, updates the shared copy or unshares it; readers of the
 * entry read the copy, like it and comment on it. Errors are translation keys.
 */
export const createSharedAiChatService = (authFetch: AuthFetchFunction) => ({
  fetchState(entryId: number): Promise<ServiceResult<SharedAiChatState>> {
    return requestJson(authFetch(`/api/ai/chat/${entryId}/share`), 'aiChatShareLoadError');
  },

  /** Shares the chat as it is now, or replaces the shared copy with it. */
  share(entryId: number): Promise<ServiceResult<SharedAiChatState>> {
    return requestJson(authFetch(`/api/ai/chat/${entryId}/share`, { method: 'PUT' }), 'aiChatShareError');
  },

  /** Removes the shared copy with its likes and comments. */
  unshare(entryId: number): Promise<ServiceResult<SharedAiChatState>> {
    return requestJson(authFetch(`/api/ai/chat/${entryId}/share`, { method: 'DELETE' }), 'aiChatUnshareError');
  },

  fetchChat(entryId: number): Promise<ServiceResult<SharedAiChat>> {
    return requestJson(authFetch(`/api/entries/${entryId}/ai-chat`), 'aiChatSharedLoadError');
  },

  setLike(entryId: number, like: boolean): Promise<ServiceResult<LikeState>> {
    const request = like
      ? authFetch(`/api/entries/${entryId}/ai-chat/like`, { method: 'PUT' })
      : authFetch(`/api/entries/${entryId}/ai-chat/like`, { method: 'DELETE' });
    return requestJson(request, 'Failed to update the like');
  },

  addComment(entryId: number, content: string): Promise<ServiceResult<SharedAiChatComment>> {
    return requestJson(
      authFetch(`/api/entries/${entryId}/ai-chat/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      }),
      'commentPostError',
    );
  },

  deleteComment(entryId: number, commentId: number): Promise<ServiceResult<CommentDeleted>> {
    return requestJson(
      authFetch(`/api/entries/${entryId}/ai-chat/comments/${commentId}`, { method: 'DELETE' }),
      'commentDeleteError',
    );
  },
});

export type SharedAiChatService = ReturnType<typeof createSharedAiChatService>;
