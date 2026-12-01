import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Entry } from './entry.entity';
import type { ReportReason } from './entry-report.entity';
import { User } from './user.entity';

/**
 * What a moderation decision did: dismissing the reports, asking the writer to make the entry private by a
 * deadline, hiding or removing it, suspending or banning the writer from sharing, the entry hidden by itself
 * when the deadline passed with it still shared (`auto_hide`), an admin lifting a suspension or a ban (`lift`), and
 * removing the AI chat shared under the entry (`remove_ai_chat`).
 */
export const MODERATION_ACTIONS = [
  'dismiss',
  'request_private',
  'hide_entry',
  'remove_entry',
  'suspend',
  'ban',
  'auto_hide',
  'lift',
  'remove_ai_chat',
] as const;
export type ModerationActionKind = (typeof MODERATION_ACTIONS)[number];

/**
 * The audit log of moderation: one row per action, by the admin who took it (null for the deadline passing, or
 * once that admin's account is purged), about the writer and the entry (null once the entry is deleted).
 */
@Entity('moderation_actions')
export class ModerationAction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'admin_id', type: 'integer', nullable: true })
  adminId: number | null;

  @Column({ name: 'writer_id', type: 'integer' })
  writerId: number;

  @Column({ name: 'entry_id', type: 'integer', nullable: true })
  entryId: number | null;

  @Column({ type: 'varchar', length: 20 })
  action: ModerationActionKind;

  @Column({ type: 'varchar', length: 20, nullable: true })
  reason: ReportReason | null;

  /** For `request_private`: by when the entry must be private. */
  @Column({ type: 'timestamptz', nullable: true })
  deadline: Date | null;

  /** For `suspend`: until when the writer may not share. */
  @Column({ type: 'timestamptz', nullable: true })
  until: Date | null;

  /** For `lift` (and only it): why the admin lifted the restriction, for admins alone. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;

  /** For `request_private`: when the deadline was dealt with (the entry was private by then, or was hidden). */
  @Column({ name: 'settled_at', type: 'timestamptz', nullable: true })
  settledAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'admin_id' })
  admin: User | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'writer_id' })
  writer: User;

  @ManyToOne(() => Entry, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry | null;
}
