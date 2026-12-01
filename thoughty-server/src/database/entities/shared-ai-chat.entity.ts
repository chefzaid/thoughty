import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Entry } from './entry.entity';
import { User } from './user.entity';

/** One message of a shared AI chat, as the chat held it when it was shared. */
export interface SharedAiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export const SHARED_AI_CHAT_COMMENT_MAX_LENGTH = 1000;

/**
 * The AI chat of an entry, shared under it: a snapshot of its messages taken when the writer shared it (or last
 * updated it). Who may read it is the entry's audience, read when it is read, never stored here.
 */
@Entity('shared_ai_chats')
@Unique('uq_shared_ai_chats_entry', ['entryId'])
@Index('idx_shared_ai_chats_user', ['userId'])
export class SharedAiChat {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'entry_id', type: 'integer' })
  entryId: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'jsonb' })
  messages: SharedAiChatMessage[];

  @Column({ name: 'shared_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  sharedAt: Date;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}

/** A reader's like of a shared AI chat; it goes when the chat is unshared. */
@Entity('shared_ai_chat_likes')
@Index('idx_shared_ai_chat_likes_user', ['userId'])
export class SharedAiChatLike {
  @PrimaryColumn({ name: 'shared_chat_id', type: 'integer' })
  sharedChatId: number;

  @PrimaryColumn({ name: 'user_id', type: 'integer' })
  userId: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => SharedAiChat, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shared_chat_id' })
  sharedChat: SharedAiChat;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}

/** A reader's comment on a shared AI chat; it goes when the chat is unshared. */
@Entity('shared_ai_chat_comments')
@Index('idx_shared_ai_chat_comments_chat', ['sharedChatId', 'createdAt'])
@Index('idx_shared_ai_chat_comments_user', ['userId'])
export class SharedAiChatComment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'shared_chat_id', type: 'integer' })
  sharedChatId: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: SHARED_AI_CHAT_COMMENT_MAX_LENGTH })
  content: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => SharedAiChat, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shared_chat_id' })
  sharedChat: SharedAiChat;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
