import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { useFeedService } from '../../hooks/useFeedService';
import { createMessagesService, type ConversationList } from '../../services/api';
import { useRealtimePollInterval } from '../Realtime/realtime';
import { CONVERSATIONS_POLL_MS, CONVERSATIONS_QUERY_KEY, threadKey } from './useMessages';

export const MESSAGE_REQUESTS_QUERY_KEY = ['conversations', 'requests'] as const;

/** Resolves to null once done, or to the translation key of why it was not. */
type Outcome = Promise<string | null>;

/** The message requests waiting for the reader, the most recent first, read again with the conversations. */
export function useMessageRequests() {
  const service = useAuthenticatedService(createMessagesService);
  return useQuery({
    queryKey: MESSAGE_REQUESTS_QUERY_KEY,
    queryFn: async (): Promise<ConversationList> => {
      const result = await service.requests();
      if (!result.data) throw new Error(result.error ?? 'messageRequestsLoadError');
      return result.data;
    },
    refetchInterval: useRealtimePollInterval(CONVERSATIONS_POLL_MS),
  });
}

/**
 * Answering a message request sent to the reader: accepting it (it joins their conversations, and both may
 * write), declining it (it leaves their Messages, quietly), or declining it and blocking its writer.
 */
export function useMessageRequestActions(conversationId: number) {
  const service = useAuthenticatedService(createMessagesService);
  const feedService = useFeedService();
  const queryClient = useQueryClient();

  const accept = useCallback(async (): Outcome => {
    const result = await service.acceptRequest(conversationId);
    if (!result.data) return result.error ?? 'messageRequestActionError';
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: threadKey(conversationId) }),
      queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true }),
      queryClient.invalidateQueries({ queryKey: MESSAGE_REQUESTS_QUERY_KEY }),
    ]);
    return null;
  }, [conversationId, queryClient, service]);

  const decline = useCallback(async (): Outcome => {
    const result = await service.declineRequest(conversationId);
    if (!result.data) return result.error ?? 'messageRequestActionError';
    queryClient.setQueryData(MESSAGE_REQUESTS_QUERY_KEY, result.data);
    queryClient.removeQueries({ queryKey: threadKey(conversationId) });
    return null;
  }, [conversationId, queryClient, service]);

  /** Declines the request first, so it does not come back if the writer is unblocked, then blocks them. */
  const block = useCallback(async (writerId: number): Outcome => {
    const declined = await decline();
    if (declined) return declined;
    const result = await feedService.setWriterBlocked(writerId, true);
    return result.data ? null : result.error || 'writerBlockError';
  }, [decline, feedService]);

  return { accept, decline, block };
}
