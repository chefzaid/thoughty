import { useEffect, useState } from 'react';

import type { SharedAiChat, SharedAiChatComment, SharedAiChatService } from '../../services/api';
import { useRealtimeChanges } from '../Realtime/realtime';

/** What the API answers once the chat is out of the reader's reach: unshared, or its entry no longer theirs to read. */
const GONE = new Set(['apiError_AI_CHAT_NOT_SHARED', 'apiError_ENTRY_NOT_FOUND', 'apiError_FOLLOW_APPROVAL_REQUIRED']);

/**
 * Loads the AI chat shared under an entry and keeps it in step with what the reader comments and deletes. While it is
 * open, a push saying the entry's likes or comments changed (the writer updated or unshared the chat, someone liked
 * or commented) reads it again: a chat gone meanwhile (unshared, the entry made private, a block) shows as gone at
 * once, and any other failed read keeps what shows.
 */
export function useSharedAiChat(entryId: number, service: SharedAiChatService) {
  const [chat, setChat] = useState<SharedAiChat | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  /** How many pushes asked to read the chat again: 0 for the first read. */
  const [reads, setReads] = useState(0);

  useEffect(() => {
    let active = true;
    void service.fetchChat(entryId).then((result) => {
      if (!active) return;
      if (result.data) {
        setChat(result.data);
        setLoadError(null);
      } else if (GONE.has(result.error ?? '')) {
        // However it went out of reach, the reader is told the same: it is no longer shared with them
        setChat(null);
        setLoadError('apiError_AI_CHAT_NOT_SHARED');
      } else if (reads === 0) {
        setLoadError(result.error ?? 'aiChatSharedLoadError');
      }
    });
    return () => {
      active = false;
    };
  }, [entryId, service, reads]);

  useRealtimeChanges((changes) => {
    if (changes.resync || changes.entries.has(entryId)) setReads((count) => count + 1);
  });

  /** Resolves whether the comment was posted; a refusal says why (comments closed, followers only). */
  const post = async (content: string): Promise<boolean> => {
    setActionError(null);
    const result = await service.addComment(entryId, content);
    if (!result.data) {
      setActionError(result.error || 'commentPostError');
      return false;
    }
    const comment = result.data;
    setChat((current) => current && {
      ...current,
      comments: [...current.comments, comment],
      commentTotal: current.commentTotal + 1,
    });
    return true;
  };

  const remove = async (comment: SharedAiChatComment) => {
    setActionError(null);
    const result = await service.deleteComment(entryId, comment.id);
    if (!result.data) {
      setActionError('commentDeleteError');
      return;
    }
    setChat((current) => current && {
      ...current,
      comments: current.comments.filter((candidate) => candidate.id !== comment.id),
      commentTotal: Math.max(0, current.commentTotal - 1),
    });
  };

  return { chat, loading: chat === null && loadError === null, loadError, actionError, post, remove };
}
