import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { assertMayShare } from '@/common/entry-audience';
import { apiError } from '@/common/errors';
import { entryChanged, notifyRealtime } from '@/common/realtime/realtime-events';
import { Entry, SharedAiChat } from '@/database/entities';
import type { SharedAiChatStateDto } from './dto';

type OwnEntry = Pick<Entry, 'id' | 'visibility'>;

interface StateRow {
  shared_at: Date;
  message_count: number | string;
  up_to_date: boolean;
}

/**
 * The writer's side of sharing an entry's AI chat under the entry: a snapshot of the chat the server keeps
 * (`ai_chat_histories`; a diary on the writer's own model keeps its chats in the browser, so they cannot be shared),
 * taken when shared and replaced when the writer updates it, and removed with its likes and comments when unshared.
 */
@Injectable()
export class SharedAiChatsService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(SharedAiChat)
    private readonly chatRepository: Repository<SharedAiChat>,
  ) {}

  async state(userId: number, entryId: number): Promise<SharedAiChatStateDto> {
    return this.readState(userId, await this.ownEntry(userId, entryId));
  }

  /**
   * Shares the chat as it is now, or replaces the shared copy with it (its likes and comments stay). Only the chat of
   * a shared entry (`400 AI_CHAT_ENTRY_PRIVATE`) with at least one message (`404 AI_CHAT_NOT_FOUND`), by a writer
   * moderation lets share (`403 SHARING_RESTRICTED`).
   */
  async share(userId: number, entryId: number): Promise<SharedAiChatStateDto> {
    const entry = await this.ownEntry(userId, entryId);
    if (entry.visibility === 'private') {
      throw apiError(BadRequestException, 'AI_CHAT_ENTRY_PRIVATE');
    }
    await assertMayShare(this.entryRepository, userId);
    const rows = (await this.chatRepository.query(
      `INSERT INTO shared_ai_chats (entry_id, user_id, messages, shared_at)
       SELECT h.entry_id, h.user_id, h.messages, CURRENT_TIMESTAMP
         FROM ai_chat_histories h
        WHERE h.entry_id = $1 AND h.user_id = $2 AND jsonb_array_length(h.messages) > 0
       ON CONFLICT ON CONSTRAINT uq_shared_ai_chats_entry
       DO UPDATE SET messages = EXCLUDED.messages, shared_at = EXCLUDED.shared_at
       RETURNING id`,
      [entryId, userId],
    )) as { id: number }[];
    if (rows.length === 0) {
      throw apiError(NotFoundException, 'AI_CHAT_NOT_FOUND');
    }
    await notifyRealtime(this.chatRepository, [entryChanged(entryId)]);
    return this.readState(userId, entry);
  }

  /** Takes the chat away from readers, with its likes and comments, for good; nothing to do when it is not shared. */
  async unshare(userId: number, entryId: number): Promise<SharedAiChatStateDto> {
    const entry = await this.ownEntry(userId, entryId);
    const { affected } = await this.chatRepository.delete({ entryId, userId });
    if (affected) {
      await notifyRealtime(this.chatRepository, [entryChanged(entryId)]);
    }
    return this.readState(userId, entry);
  }

  /** The writer's own entry outside the recycle bin; anything else answers as missing. */
  private async ownEntry(userId: number, entryId: number): Promise<OwnEntry> {
    const entry = await this.entryRepository.findOne({
      where: { id: entryId, userId },
      select: { id: true, visibility: true },
    });
    if (!entry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    return entry;
  }

  private async readState(userId: number, entry: OwnEntry): Promise<SharedAiChatStateDto> {
    const [row] = (await this.chatRepository.query(
      `SELECT sc.shared_at, jsonb_array_length(sc.messages) AS message_count,
              COALESCE(sc.messages = h.messages, false) AS up_to_date
         FROM shared_ai_chats sc
         LEFT JOIN ai_chat_histories h ON h.entry_id = sc.entry_id AND h.user_id = sc.user_id
        WHERE sc.entry_id = $1 AND sc.user_id = $2`,
      [entry.id, userId],
    )) as StateRow[];
    return {
      entryId: entry.id,
      sharedAt: row ? new Date(row.shared_at).toISOString() : null,
      messageCount: row ? Number(row.message_count) : 0,
      upToDate: row?.up_to_date === true,
      entryShared: entry.visibility !== 'private',
    };
  }
}
