import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LifeLog } from './life-log.entity';
import type { LifeMetricLabel } from './life-metric.entity';

/**
 * What a log's field holds (ADR 0029 › Logs). The database takes every type the epic plans: the metric types, a day, a
 * span of days, a place, an amount of money, a link and people; the API offers those built so far.
 */
export const LIFE_LOG_FIELD_TYPES = [
  'rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text', 'date', 'date_range', 'location', 'money', 'link', 'people',
] as const;
export type LifeLogFieldType = (typeof LIFE_LOG_FIELD_TYPES)[number];

/** Field names are unique per log, ignoring case. */
export const LIFE_LOG_FIELD_NAME_UNIQUE_INDEX = 'uq_life_log_fields_log_name';

/** A field the items of a log fill: a trip's country, a book's author, a purchase's cost. */
@Entity('life_log_fields')
// A unique expression index (`log_id, lower(name)`) TypeORM cannot describe; the migration builds it.
@Index(LIFE_LOG_FIELD_NAME_UNIQUE_INDEX, { synchronize: false })
export class LifeLogField {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'log_id', type: 'integer' })
  logId: number;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'varchar', length: 16 })
  type: LifeLogFieldType;

  /** A rating's scale or a number's or an amount's range, read as text by `pg`. */
  @Column({ name: 'min_value', type: 'numeric', precision: 20, scale: 6, nullable: true })
  minValue: string | null;

  @Column({ name: 'max_value', type: 'numeric', precision: 20, scale: 6, nullable: true })
  maxValue: string | null;

  /** A number's unit, or an amount's currency. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  unit: string | null;

  /** A rating's words for its values, or a choice's options by key. */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  labels: LifeMetricLabel[];

  @Column({ type: 'integer', default: 0 })
  position: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => LifeLog, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'log_id' })
  log: LifeLog;
}
