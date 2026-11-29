import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createMessagesService, type ConversationList, type NewGroup, type ServiceResult } from '../../services/api';
import { CONVERSATIONS_QUERY_KEY, UNREAD_MESSAGES_QUERY_KEY, threadKey } from './useMessages';

/** Resolves to null once done, or to the translation key of why it was not. */
type Outcome = Promise<string | null>;

/** Making a group with its first message; resolves to the new group's id, or to why it was not made. */
export function useCreateGroup() {
  const service = useAuthenticatedService(createMessagesService);
  const queryClient = useQueryClient();
  return useCallback(async (group: NewGroup): Promise<{ id: number } | { error: string }> => {
    const result = await service.createGroup(group);
    if (!result.data) return { error: result.error ?? 'groupCreateError' };
    void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true });
    return { id: result.data.id };
  }, [queryClient, service]);
}

/**
 * A group's own actions: renaming it and adding a member (its creator only), and leaving it, after which it goes
 * from the list and the unread count.
 */
export function useGroupActions(conversationId: number) {
  const service = useAuthenticatedService(createMessagesService);
  const queryClient = useQueryClient();

  const refresh = useCallback(async <T,>(request: Promise<ServiceResult<T>>, fallback: string): Outcome => {
    const result = await request;
    if (!result.data) return result.error ?? fallback;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: threadKey(conversationId) }),
      queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true }),
    ]);
    return null;
  }, [conversationId, queryClient]);

  const rename = useCallback((name: string): Outcome =>
    refresh(service.renameGroup(conversationId, name.trim() || null), 'groupRenameError'), [conversationId, refresh, service]);

  const addMember = useCallback((userId: number): Outcome =>
    refresh(service.addGroupMember(conversationId, userId), 'groupAddMemberError'), [conversationId, refresh, service]);

  const leave = useCallback(async (): Outcome => {
    const result = await service.leaveGroup(conversationId);
    if (!result.data) return result.error ?? 'groupLeaveError';
    queryClient.setQueryData(UNREAD_MESSAGES_QUERY_KEY, result.data);
    queryClient.setQueryData<ConversationList>(CONVERSATIONS_QUERY_KEY, (data) =>
      data && { conversations: data.conversations.filter((conversation) => conversation.id !== conversationId) });
    queryClient.removeQueries({ queryKey: threadKey(conversationId) });
    await queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true });
    return null;
  }, [conversationId, queryClient, service]);

  return { rename, addMember, leave };
}
