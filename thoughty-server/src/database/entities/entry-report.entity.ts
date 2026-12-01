import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Entry } from './entry.entity';
import { User } from './user.entity';

/** Why a reader reports an entry. */
export const REPORT_REASONS = ['violence', 'hate', 'harassment', 'self_harm', 'sexual', 'spam', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** How serious the AI pre-check reads an entry for the reason given. */
export const REPORT_SEVERITIES = ['none', 'low', 'medium', 'high'] as const;
export type ReportSeverity = (typeof REPORT_SEVERITIES)[number];

/** Waiting for the AI pre-check, checked by it, or queued without it (no AI configured, or it failed). */
export type ReportAiStatus = 'pending' | 'checked' | 'not_checked';
export type ReportStatus = 'open' | 'dismissed' | 'upheld';

/** What a report is about: the entry, or the AI chat its writer shared under it. */
export const REPORT_SUBJECTS = ['entry', 'ai_chat'] as const;
export type ReportSubject = (typeof REPORT_SUBJECTS)[number];

/**
 * A reader's report of an entry shared with them (public or with selected people), or of the AI chat shared under
 * it, one of each per reader and entry. The
 * entry's writer is never told who sent it; once the reporter's account is purged the report stays, without them.
 */
@Entity('entry_reports')
@Unique('uq_entry_reports_entry_reporter_subject', ['entryId', 'reporterId', 'subject'])
export class EntryReport {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'entry_id', type: 'integer' })
  entryId: number;

  @Column({ name: 'reporter_id', type: 'integer', nullable: true })
  reporterId: number | null;

  @Column({ type: 'varchar', length: 8, default: 'entry' })
  subject: ReportSubject;

  @Column({ type: 'varchar', length: 20 })
  reason: ReportReason;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;

  @Column({ type: 'varchar', length: 12, default: 'open' })
  status: ReportStatus;

  @Column({ name: 'ai_status', type: 'varchar', length: 12, default: 'pending' })
  aiStatus: ReportAiStatus;

  @Column({ name: 'ai_severity', type: 'varchar', length: 8, nullable: true })
  aiSeverity: ReportSeverity | null;

  @Column({ name: 'ai_rationale', type: 'varchar', length: 300, nullable: true })
  aiRationale: string | null;

  @Column({ name: 'ai_model', type: 'varchar', length: 200, nullable: true })
  aiModel: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reporter_id' })
  reporter: User | null;
}
