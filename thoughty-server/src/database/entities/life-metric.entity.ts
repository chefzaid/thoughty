import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LifeArea } from './life-area.entity';
import { LifeSubArea } from './life-sub-area.entity';

/**
 * What a metric records (ADR 0029). The database takes every type the epic plans for; the API offers those built so
 * far: a rating on a scale, a number with a unit, a duration, yes or no, a choice from the writer's list, how often
 * (Never to Many), a trend (`--` to `++`) and a text.
 */
export const LIFE_METRIC_TYPES = ['rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text'] as const;
export type LifeMetricType = (typeof LIFE_METRIC_TYPES)[number];

/** How often a metric is recorded: one value per day, week, month, quarter or year. */
export const LIFE_METRIC_FREQUENCIES = ['day', 'week', 'month', 'quarter', 'year'] as const;
export type LifeMetricFrequency = (typeof LIFE_METRIC_FREQUENCIES)[number];

/** Whether a higher value is better, worse, or neither (a weight, a count of trips). */
export const LIFE_METRIC_DIRECTIONS = ['higher', 'lower', 'neutral'] as const;
export type LifeMetricDirection = (typeof LIFE_METRIC_DIRECTIONS)[number];

/** The words the writer gives a value of a rating's scale (5 = Excellent), or a choice's options by their key. */
export interface LifeMetricLabel {
  value: number;
  label: string;
}

/** Metric names are unique per area, ignoring case. */
export const LIFE_METRIC_NAME_UNIQUE_INDEX = 'uq_life_metrics_area_name';

/** A writer-defined measure in a Life ERP area: Happiness 1–5 each month, weight in kg each year. */
@Entity('life_metrics')
// A unique expression index (`area_id, lower(name)`) TypeORM cannot describe; the migration builds it.
@Index(LIFE_METRIC_NAME_UNIQUE_INDEX, { synchronize: false })
@Index('idx_life_metrics_sub_area', ['subAreaId'], { where: 'sub_area_id IS NOT NULL' })
export class LifeMetric {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'area_id', type: 'integer' })
  areaId: number;

  /** The sub-area it is grouped under, or null for the area itself. */
  @Column({ name: 'sub_area_id', type: 'integer', nullable: true })
  subAreaId: number | null;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  /** What each value means, shown beside the metric. */
  @Column({ name: 'help_text', type: 'varchar', length: 500, nullable: true })
  helpText: string | null;

  @Column({ type: 'varchar', length: 16 })
  type: LifeMetricType;

  @Column({ type: 'varchar', length: 10 })
  frequency: LifeMetricFrequency;

  @Column({ type: 'varchar', length: 10, default: 'higher' })
  direction: LifeMetricDirection;

  /** The lowest value it takes: a rating's scale starts there; a number's is optional. Read as text by `pg`. */
  @Column({ name: 'min_value', type: 'numeric', precision: 20, scale: 6, nullable: true })
  minValue: string | null;

  /** The highest value it takes, as `minValue`. */
  @Column({ name: 'max_value', type: 'numeric', precision: 20, scale: 6, nullable: true })
  maxValue: string | null;

  /** A number's unit (kg, km), or the unit of time a duration counts in (`hours`); null for the other types. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  unit: string | null;

  /** A rating's words for some of its values, by value; a choice's options, by their key. */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  labels: LifeMetricLabel[];

  @Column({ type: 'integer', default: 0 })
  position: number;

  /** When the writer archived it, keeping its values; null while it is tracked. */
  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => LifeArea, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'area_id' })
  area: LifeArea;

  @ManyToOne(() => LifeSubArea, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sub_area_id' })
  subArea: LifeSubArea | null;
}
