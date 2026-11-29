import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { Conversation } from './conversation.entity';
import { User } from './user.entity';

/** A writer in a conversation, and the newest message they have read in it (0 before any). */
@Entity('conversation_members')
@Index('idx_conversation_members_user', ['userId'])
@Index('uq_conversation_members_creator', ['conversationId'], { unique: true, where: 'is_creator' })
export class ConversationMember {
  @PrimaryColumn({ name: 'conversation_id', type: 'integer' })
  conversationId: number;

  @PrimaryColumn({ name: 'user_id', type: 'integer' })
  userId: number;

  /** The id of the newest message the writer has seen; the others' messages after it are unread. */
  @Column({ name: 'last_read_message_id', type: 'integer', default: 0 })
  lastReadMessageId: number;

  /**
   * The newest message when the writer last deleted the conversation for themselves (0 if never): only the
   * messages after it are still there for them.
   */
  @Column({ name: 'deleted_up_to_message_id', type: 'integer', default: 0 })
  deletedUpToMessageId: number;

  /**
   * The writer made the group, so they alone may add members or rename it, while they are in it: leaving takes
   * their row, and the mark, away. False one-to-one.
   */
  @Column({ name: 'is_creator', type: 'boolean', default: false })
  isCreator: boolean;

  @CreateDateColumn({ name: 'joined_at', type: 'timestamptz' })
  joinedAt: Date;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id' })
  conversation: Conversation;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
