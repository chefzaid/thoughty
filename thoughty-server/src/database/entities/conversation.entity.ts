import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from './user.entity';

/** How many writers a group may hold, its creator included. */
export const GROUP_MEMBER_LIMIT = 20;
/** How long a group's name may be, in characters. */
export const GROUP_NAME_MAX_LENGTH = 80;

/**
 * A conversation between writers. A one-to-one conversation names its two writers, the lower id first, so
 * there is one per pair and it goes when either account is purged. A group names neither: it has an optional
 * name, and its creator is marked among its members (`ConversationMember.isCreator`).
 */
@Entity('conversations')
@Unique('uq_conversations_direct', ['directLowId', 'directHighId'])
@Check('chk_conversations_direct_order', 'direct_low_id < direct_high_id')
@Check(
  'chk_conversations_kind',
  `(is_group AND direct_low_id IS NULL AND direct_high_id IS NULL)
          OR (NOT is_group AND direct_low_id IS NOT NULL AND direct_high_id IS NOT NULL AND name IS NULL)`,
)
export class Conversation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'is_group', type: 'boolean', default: false })
  isGroup: boolean;

  /** A group's name, given by its creator; null shows its members' names instead (always null one-to-one). */
  @Column({ name: 'name', type: 'varchar', length: GROUP_NAME_MAX_LENGTH, nullable: true })
  name: string | null;

  @Column({ name: 'direct_low_id', type: 'integer', nullable: true })
  directLowId: number | null;

  @Column({ name: 'direct_high_id', type: 'integer', nullable: true })
  directHighId: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  /** When its newest message was sent; null until the first one, and the list leaves it out until then. */
  @Column({ name: 'last_message_at', type: 'timestamptz', nullable: true })
  lastMessageAt: Date | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'direct_low_id' })
  directLow: User | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'direct_high_id' })
  directHigh: User | null;
}
