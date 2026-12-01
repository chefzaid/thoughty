import { NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import type { Entry, SharedAiChatMessage } from '@/database/entities';
import { findFeedVisibleEntry } from '@/modules/social/public-feed-visibility';

export interface ReadableSharedChat {
  entry: Pick<Entry, 'id' | 'userId' | 'commentPolicy'>;
  chat: { id: number; messages: SharedAiChatMessage[]; sharedAt: Date };
}

/**
 * The AI chat shared under an entry, for a reader: it has exactly the entry's audience, read now through the shared
 * rule (`findFeedVisibleEntry`: public, or shared with them; moderation-visible, unarchived, outside the recycle bin;
 * by a writer who may share and has no block with them). So an entry made private, moved to the recycle bin or
 * hidden, a writer suspended from sharing, or a block takes the chat away at once. Anything else answers as missing
 * (`404 ENTRY_NOT_FOUND`), a teaser `403 FOLLOW_APPROVAL_REQUIRED` (unless `readable` is false: taking back a like
 * stays possible), and an entry without a shared chat `404 AI_CHAT_NOT_SHARED`.
 */
export async function findReadableSharedChat(
  entryRepository: Repository<Entry>,
  entryId: number,
  viewerId: number,
  { readable = true }: { readable?: boolean } = {},
): Promise<ReadableSharedChat> {
  const entry = await findFeedVisibleEntry(entryRepository, entryId, viewerId, { readable });
  const [chat] = (await entryRepository.query(
    'SELECT id, messages, shared_at FROM shared_ai_chats WHERE entry_id = $1',
    [entryId],
  )) as { id: number; messages: SharedAiChatMessage[]; shared_at: Date }[];
  if (!chat) {
    throw apiError(NotFoundException, 'AI_CHAT_NOT_SHARED');
  }
  return { entry, chat: { id: Number(chat.id), messages: chat.messages, sharedAt: chat.shared_at } };
}
