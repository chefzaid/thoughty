import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LifeLog } from './life-log.entity';
import { LifeMetric } from './life-metric.entity';
import { User } from './user.entity';

/**
 * What a widget shows (ADR 0029 › Area scores and dashboards): a metric's chart (`metric`) or its latest value
 * (`latest`, such as a net worth), the area and life scores (`scores`), the wheel of life (`wheel`), a log's latest items
 * (`log`), the goals, the habits' streaks, the journal's writing activity and moods, and the life events (`events`: the
 * latest ones and the year's achievements and misfortunes).
 */
export const LIFE_WIDGET_KINDS = ['metric', 'latest', 'scores', 'wheel', 'log', 'goals', 'habits', 'activity', 'moods', 'events', 'tags'] as const;
export type LifeWidgetKind = (typeof LIFE_WIDGET_KINDS)[number];

/** How a metric's widget or the scores' draw: lines, bars, stacked bars (scores), a pie chart, a heatmap of coloured cells, or a daily calendar (`metric` only). */
export const LIFE_WIDGET_CHARTS = ['line', 'bar', 'heatmap', 'stacked', 'pie', 'calendar'] as const;
export type LifeWidgetChart = (typeof LIFE_WIDGET_CHARTS)[number];

/** The periods the scores and the wheel read: months, quarters or years. */
export const LIFE_WIDGET_SPANS = ['month', 'quarter', 'year'] as const;
export type LifeWidgetSpan = (typeof LIFE_WIDGET_SPANS)[number];

/** One of the writer's dashboards, in their order, with its widgets in theirs. It goes with the account. */
@Entity('life_dashboards')
@Index('idx_life_dashboards_user', ['userId', 'position'])
export class LifeDashboard {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'integer', default: 0 })
  position: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => LifeDashboardWidget, (widget) => widget.dashboard)
  widgets: LifeDashboardWidget[];
}

/**
 * A widget of a dashboard: its kind, the metric or log it shows when its kind shows one, how it is drawn and over which
 * periods. It goes with its dashboard, and with its metric or log.
 */
@Entity('life_dashboard_widgets')
@Index('idx_life_dashboard_widgets_dashboard', ['dashboardId', 'position'])
export class LifeDashboardWidget {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'dashboard_id', type: 'integer' })
  dashboardId: number;

  @Column({ type: 'varchar', length: 10 })
  kind: LifeWidgetKind;

  /** The metric a `metric` or `latest` widget shows; null for the other kinds. */
  @Column({ name: 'metric_id', type: 'integer', nullable: true })
  metricId: number | null;

  /** The log a `log` widget lists the latest items of; null for the other kinds. */
  @Column({ name: 'log_id', type: 'integer', nullable: true })
  logId: number | null;

  /** How a `metric` or `scores` widget draws; null for the other kinds. */
  @Column({ type: 'varchar', length: 8, nullable: true })
  chart: LifeWidgetChart | null;

  /** The periods a `scores` or `wheel` widget reads; null for the other kinds. */
  @Column({ type: 'varchar', length: 8, nullable: true })
  span: LifeWidgetSpan | null;

  @Column({ type: 'integer', default: 0 })
  position: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => LifeDashboard, (dashboard) => dashboard.widgets, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dashboard_id' })
  dashboard: LifeDashboard;

  @ManyToOne(() => LifeMetric, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'metric_id' })
  metric: LifeMetric | null;

  @ManyToOne(() => LifeLog, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'log_id' })
  log: LifeLog | null;
}
