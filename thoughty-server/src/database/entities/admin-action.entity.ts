import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';

/**
 * What an admin did in the Admin area, besides moderation (which keeps its own log, `moderation_actions`): set or
 * clear the AI model of a task (`ai_model_set`, `ai_model_clear`), turn AI off or back on for a writer
 * (`ai_disable`, `ai_enable`), and change an app-wide setting: publish or unpublish the announcement
 * (`banner_publish`, `banner_unpublish`), turn read-only maintenance on or off (`maintenance_on`, `maintenance_off`),
 * set a limit or reset it to its default (`limit_set`, `limit_reset`).
 */
export const ADMIN_SETTING_ACTIONS = [
  'banner_publish',
  'banner_unpublish',
  'maintenance_on',
  'maintenance_off',
  'limit_set',
  'limit_reset',
] as const;
export const ADMIN_ACTIONS = ['ai_model_set', 'ai_model_clear', 'ai_disable', 'ai_enable', ...ADMIN_SETTING_ACTIONS] as const;
export type AdminActionKind = (typeof ADMIN_ACTIONS)[number];
export type AdminSettingAction = (typeof ADMIN_SETTING_ACTIONS)[number];

/**
 * The audit log of the Admin area: one row per change, by the admin who made it (null once their account is purged).
 * A model change names the task and the models before and after; an AI access change names the writer (the row goes
 * with the writer's account) and carries the admin's note, for admins alone; an app-wide setting's change names the
 * setting's key in `app_settings`, its value before and after (null for none), and the admin's note if they gave one.
 */
@Entity('admin_actions')
@Index('idx_admin_actions_writer', ['writerId', 'createdAt'])
export class AdminAction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'admin_id', type: 'integer', nullable: true })
  adminId: number | null;

  @Column({ type: 'varchar', length: 20 })
  action: AdminActionKind;

  /** For a model change: the task. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  task: string | null;

  /** For a model change: the admin override before it (null for none). */
  @Column({ name: 'previous_model', type: 'varchar', length: 200, nullable: true })
  previousModel: string | null;

  /** For `ai_model_set`: the override it sets. */
  @Column({ type: 'varchar', length: 200, nullable: true })
  model: string | null;

  /** For an AI access change: the writer. */
  @Column({ name: 'writer_id', type: 'integer', nullable: true })
  writerId: number | null;

  /** For an app-wide setting's change: its key in `app_settings`. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  setting: string | null;

  /** For an app-wide setting's change: the stored value before (null for none). */
  @Column({ name: 'previous_value', type: 'text', nullable: true })
  previousValue: string | null;

  /** For an app-wide setting's change: the stored value after (null once removed). */
  @Column({ type: 'text', nullable: true })
  value: string | null;

  /** Why: required for an AI access change, optional for an app-wide setting's; for admins alone. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'admin_id' })
  admin: User | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'writer_id' })
  writer: User | null;
}
