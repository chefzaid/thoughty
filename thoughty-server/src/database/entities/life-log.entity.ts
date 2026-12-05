import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LifeArea } from './life-area.entity';

/** Log names are unique per area, ignoring case. */
export const LIFE_LOG_NAME_UNIQUE_INDEX = 'uq_life_logs_area_name';

/** A writer-defined log of events or things in a Life ERP area (ADR 0029 › Logs): Trips, Books, Purchases. */
@Entity('life_logs')
// A unique expression index (`area_id, lower(name)`) TypeORM cannot describe; the migration builds it.
@Index(LIFE_LOG_NAME_UNIQUE_INDEX, { synchronize: false })
export class LifeLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'area_id', type: 'integer' })
  areaId: number;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  /** An emoji, or null for the default one. */
  @Column({ type: 'varchar', length: 16, nullable: true })
  icon: string | null;

  @Column({ type: 'integer', default: 0 })
  position: number;

  /** Set while the log is archived: its items are kept as they are. */
  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => LifeArea, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'area_id' })
  area: LifeArea;
}
