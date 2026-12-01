import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';

/**
 * Settings of the whole deployment that admins change from the Admin area, one row per key: the AI model of a task
 * (`ai.model.<task>`), the announcement (`announcement`, JSON), read-only maintenance (`maintenance`, JSON, present
 * while on) and each limit's override (`limit.<key>`). The API and the worker read them through a short cache
 * (`AppSettingsCacheService`), so a change reaches every replica within its time to live. `updated_by` is the admin
 * who last changed it (null once their account is purged).
 */
@Entity('app_settings')
export class AppSetting {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  key: string;

  @Column({ type: 'text' })
  value: string;

  @Column({ name: 'updated_by', type: 'integer', nullable: true })
  updatedBy: number | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'updated_by' })
  updater: User | null;
}
