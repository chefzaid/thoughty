import type { QueryClient } from '@tanstack/react-query';

import type { ConversationList } from '../../services/api';
import { CONVERSATIONS_QUERY_KEY, UNREAD_MESSAGES_QUERY_KEY, threadKey } from './useMessages';
import { MESSAGE_REQUESTS_QUERY_KEY } from './useMessageRequests';

/** Everything Messages reads: the list, the unread count, the requests and every thread. */
const ALL_MESSAGES_QUERY_KEY = ['conversations'] as const;

/**
 * Reads again what a push says changed: the unread count, the conversation list and the open thread of each
 * conversation named (only the queries on screen are read now; the others when they show), and the requests when
 * a conversation is not in the list (a new message request). `all` reads everything again. A read already under
 * way is reused, not restarted.
 */
export function refreshConversations(queryClient: QueryClient, changed: ReadonlySet<number> | 'all'): void {
  const options = { cancelRefetch: false };
  if (changed === 'all') {
    void queryClient.invalidateQueries({ queryKey: ALL_MESSAGES_QUERY_KEY }, options);
    return;
  }
  const listed = queryClient.getQueryData<ConversationList>(CONVERSATIONS_QUERY_KEY)?.conversations ?? [];
  void queryClient.invalidateQueries({ queryKey: UNREAD_MESSAGES_QUERY_KEY, exact: true }, options);
  void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true }, options);
  for (const conversationId of changed) {
    void queryClient.invalidateQueries({ queryKey: threadKey(conversationId), exact: true }, options);
  }
  if ([...changed].some((conversationId) => !listed.some((conversation) => conversation.id === conversationId))) {
    void queryClient.invalidateQueries({ queryKey: MESSAGE_REQUESTS_QUERY_KEY, exact: true }, options);
  }
}
