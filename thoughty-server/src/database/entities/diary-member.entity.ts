import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Diary } from './diary.entity';
import { User } from './user.entity';

/** The diary's owner, added with its first invite, or a co-writer they invited. */
export const DIARY_MEMBER_ROLES = ['owner', 'coWriter'] as const;
export type DiaryMemberRole = (typeof DIARY_MEMBER_ROLES)[number];

/** Invited until the writer accepts, then active: only an active member reads and writes the diary. */
export const DIARY_MEMBER_STATUSES = ['invited', 'active'] as const;
export type DiaryMemberStatus = (typeof DIARY_MEMBER_STATUSES)[number];

/** The most writers a shared diary holds, its owner and pending invites included, as a group conversation does. */
export const SHARED_DIARY_MEMBER_LIMIT = 20;

/**
 * A writer in a shared diary (ADR 0026). Every active member writes, edits, deletes and restores any entry in it;
 * each entry keeps its writer as `entries.user_id`.
 */
@Entity('diary_members')
@Unique('uq_diary_members_diary_user', ['diaryId', 'userId'])
@Index('idx_diary_members_user_status', ['userId', 'status'])
export class DiaryMember {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'diary_id', type: 'integer' })
  diaryId: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: 10 })
  role: DiaryMemberRole;

  @Column({ type: 'varchar', length: 10 })
  status: DiaryMemberStatus;

  /** Who sent the invite: the owner, or null once their account is gone (and for the owner's own row). */
  @Column({ name: 'invited_by', type: 'integer', nullable: true })
  invitedBy: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  /** When the invite was accepted (or the owner first shared the diary); null while invited. */
  @Column({ name: 'joined_at', type: 'timestamptz', nullable: true })
  joinedAt: Date | null;

  @ManyToOne(() => Diary, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'diary_id' })
  diary: Diary;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'invited_by' })
  inviter: User | null;
}
