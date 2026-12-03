import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';
import { LifeMetric } from './life-metric.entity';

/**
 * One period's value of a Life ERP metric (ADR 0029). A period without a row has no data; a row holds either a
 * number (zero included) or "not applicable", never both. The value sits in a typed column, one per kind of value.
 */
@Entity('life_metric_values')
@Unique('uq_life_metric_values_metric_period', ['metricId', 'periodStart'])
export class LifeMetricValue {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'metric_id', type: 'integer' })
  metricId: number;

  /** `YYYY-MM-DD`, the first day of the period in the writer's own calendar (a month's 1st, a year's 1 January). */
  @Column({ name: 'period_start', type: 'date' })
  periodStart: string;

  /** The number recorded (a rating's score included), read as text by `pg`; null when not applicable. */
  @Column({ name: 'number_value', type: 'numeric', precision: 20, scale: 6, nullable: true })
  numberValue: string | null;

  /** The period does not apply to the writer (no job that month): neither no data nor zero. */
  @Column({ name: 'not_applicable', type: 'boolean', default: false })
  notApplicable: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => LifeMetric, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'metric_id' })
  metric: LifeMetric;
}
