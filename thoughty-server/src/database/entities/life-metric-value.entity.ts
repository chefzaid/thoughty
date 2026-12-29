import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';
import { LifeMetric } from './life-metric.entity';

/**
 * One period's value of a Life ERP metric (ADR 0029). A period without a row has no data; a row holds one value (a
 * number, zero included, a choice or a text) or "not applicable", never two. The value sits in a typed column, one
 * per kind of value.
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

  /**
   * The number recorded (a rating's score, a duration in the metric's unit, yes as 1 and no as 0, how often from 0 to 4,
   * a trend from -2 to 2), read as text by `pg`; null for a choice, a text or not applicable.
   */
  @Column({ name: 'number_value', type: 'numeric', precision: 20, scale: 6, nullable: true })
  numberValue: string | null;

  /** A choice metric's option, by its key in the metric's `labels`. */
  @Column({ name: 'choice_value', type: 'integer', nullable: true })
  choiceValue: number | null;

  /** A text metric's words. */
  @Column({ name: 'text_value', type: 'varchar', length: 500, nullable: true })
  textValue: string | null;

  /** The period does not apply to the writer (no job that month): neither no data nor zero. */
  @Column({ name: 'not_applicable', type: 'boolean', default: false })
  notApplicable: boolean;

  /** A marker typed after `|` in the period's cell (`3 | breakup`): its words, empty for none, null for no marker. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  marker: string | null;

  /** Share of the period covered when partial (strictly between 0 and 1, e.g. 0.5 for half a month); null for a full period. */
  @Column({ type: 'numeric', precision: 5, scale: 4, nullable: true })
  coverage: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => LifeMetric, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'metric_id' })
  metric: LifeMetric;
}
