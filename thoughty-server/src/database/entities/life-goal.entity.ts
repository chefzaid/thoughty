import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LifeLogField } from './life-log-field.entity';
import { LifeLog } from './life-log.entity';
import { LifeMetric } from './life-metric.entity';
import { User } from './user.entity';

/** What a goal measures over its span: the average of the values, their total, or a count (of periods or of items). */
export const LIFE_GOAL_MEASURES = ['average', 'total', 'count'] as const;
export type LifeGoalMeasure = (typeof LIFE_GOAL_MEASURES)[number];

/** Whether the measure should reach the target (`at_least`) or stay within it (`at_most`). */
export const LIFE_GOAL_COMPARISONS = ['at_least', 'at_most'] as const;
export type LifeGoalComparison = (typeof LIFE_GOAL_COMPARISONS)[number];

/** The span a goal covers: the writer's current week, month, quarter or year, each in turn, or two days of their own. */
export const LIFE_GOAL_SPANS = ['week', 'month', 'quarter', 'year', 'dates'] as const;
export type LifeGoalSpan = (typeof LIFE_GOAL_SPANS)[number];

/**
 * A writer's goal on one of their metrics or logs (ADR 0029 › Goals, targets and habits): average Happiness at least 4
 * this year, 20 books done, 150 lifting days. Its progress is worked out from the values and items, never stored. It goes
 * with its metric, log or field, and with the account.
 */
@Entity('life_goals')
@Index('idx_life_goals_user', ['userId', 'id'])
export class LifeGoal {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  /** The writer's own words for it; null to describe it from what it measures. */
  @Column({ type: 'varchar', length: 80, nullable: true })
  name: string | null;

  /** The metric it measures, in any of the writer's areas; null for a log's goal. */
  @Column({ name: 'metric_id', type: 'integer', nullable: true })
  metricId: number | null;

  /** The log whose items done it counts, or whose field it averages or adds up; null for a metric's goal. */
  @Column({ name: 'log_id', type: 'integer', nullable: true })
  logId: number | null;

  /** The number, amount or rating field of `logId` it averages or adds up; null when it counts the items. */
  @Column({ name: 'log_field_id', type: 'integer', nullable: true })
  logFieldId: number | null;

  @Column({ type: 'varchar', length: 10 })
  measure: LifeGoalMeasure;

  @Column({ type: 'varchar', length: 8 })
  comparison: LifeGoalComparison;

  /** The number to reach or stay within. Read as text by `pg`. */
  @Column({ type: 'numeric', precision: 20, scale: 6 })
  target: string;

  @Column({ type: 'varchar', length: 8 })
  span: LifeGoalSpan;

  /** `YYYY-MM-DD`, the first day of a goal between two days; null for the other spans. */
  @Column({ name: 'starts_on', type: 'date', nullable: true })
  startsOn: string | null;

  /** `YYYY-MM-DD`, the last day of a goal between two days; null for the other spans. */
  @Column({ name: 'ends_on', type: 'date', nullable: true })
  endsOn: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => LifeMetric, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'metric_id' })
  metric: LifeMetric | null;

  @ManyToOne(() => LifeLog, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'log_id' })
  log: LifeLog | null;

  @ManyToOne(() => LifeLogField, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'log_field_id' })
  logField: LifeLogField | null;
}
