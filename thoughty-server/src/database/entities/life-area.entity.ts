import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Diary } from './diary.entity';
import { User } from './user.entity';

/** Area names are unique per writer, ignoring case. */
export const LIFE_AREA_NAME_UNIQUE_INDEX = 'uq_life_areas_user_name';

/**
 * A part of the writer's life they track in Life ERP (ADR 0029): Health, Work, Socials, or anything else. Its
 * metrics and their values go with it, and it goes with the account.
 */
@Entity('life_areas')
// A unique expression index (`user_id, lower(name)`) TypeORM cannot describe; the migration builds it.
@Index(LIFE_AREA_NAME_UNIQUE_INDEX, { synchronize: false })
export class LifeArea {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  /** An emoji, or null for the default one. */
  @Column({ type: 'varchar', length: 16, nullable: true })
  icon: string | null;

  /** `#RRGGBB` in capitals, or null. */
  @Column({ type: 'varchar', length: 7, nullable: true })
  color: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'integer', default: 0 })
  position: number;

  /** `YYYY-MM-DD`, the first day it is tracked; null for no start. Its periods before it do not count as missing. */
  @Column({ name: 'starts_on', type: 'date', nullable: true })
  startsOn: string | null;

  /** `YYYY-MM-DD`, the last day it is tracked; null while it goes on. */
  @Column({ name: 'ends_on', type: 'date', nullable: true })
  endsOn: string | null;

  /** The life era its dates come from, kept in step with it; null for dates of its own. */
  @Column({ name: 'era_id', type: 'integer', nullable: true })
  eraId: number | null;

  /** The diary whose entries the area shows next to its metrics; null for none (deleting the diary lets it go). */
  @Column({ name: 'diary_id', type: 'integer', nullable: true })
  diaryId: number | null;

  /** The tags whose entries the area shows next to its metrics, as the journal writes them. */
  @Column('text', { array: true, default: () => "'{}'" })
  tags: string[];

  /** How much the area counts in the life score (ADR 0029 › Area scores and dashboards), from 0 (left out) to 10; 1 unless the writer says otherwise. */
  @Column({ name: 'score_weight', type: 'smallint', default: 1 })
  scoreWeight: number;

  /** When true, the area is left off dashboards and the year in review; its values still follow the privacy blur. */
  @Column({ type: 'boolean', default: false })
  sensitive: boolean;

  /** When the writer archived it; null while it is tracked. */
  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Diary, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'diary_id' })
  diary: Diary | null;
}
