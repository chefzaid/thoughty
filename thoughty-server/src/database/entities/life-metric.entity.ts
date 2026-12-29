import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LifeArea } from './life-area.entity';
import { LifeSubArea } from './life-sub-area.entity';

/**
 * What a metric records (ADR 0029). The database takes every type the epic plans for; the API offers those built so
 * far: a rating on a scale, a number with a unit, a duration, yes or no, a choice from the writer's list, how often
 * (Never to Many), a trend (`--` to `++`), a text, a counter of the entries carrying a tag or mentioning someone, a formula calculated from
 * other metrics, and a metric fed by a log (its items counted, or a field of theirs summed, in each period).
 */
export const LIFE_METRIC_TYPES = ['rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text', 'counter', 'formula', 'log', 'mood'] as const;
export type LifeMetricType = (typeof LIFE_METRIC_TYPES)[number];

/** How often a metric is recorded: one value per day, week, month, quarter or year. */
export const LIFE_METRIC_FREQUENCIES = ['day', 'week', 'month', 'quarter', 'year'] as const;
export type LifeMetricFrequency = (typeof LIFE_METRIC_FREQUENCIES)[number];

/**
 * How a daily or weekly metric's values roll up into each month and year (ADR 0029 › Roll-ups): their average, sum,
 * lowest, highest, latest, or how many periods hold one.
 */
export const LIFE_METRIC_ROLLUPS = ['average', 'sum', 'min', 'max', 'last', 'count'] as const;
export type LifeMetricRollup = (typeof LIFE_METRIC_ROLLUPS)[number];

/** Whether a higher value is better, worse, or neither (a weight, a count of trips). */
export const LIFE_METRIC_DIRECTIONS = ['higher', 'lower', 'neutral'] as const;
export type LifeMetricDirection = (typeof LIFE_METRIC_DIRECTIONS)[number];

/** The words the writer gives a value of a rating's scale (5 = Excellent), or a choice's options by their key. */
export interface LifeMetricLabel {
  value: number;
  label: string;
}

/** Metric names are unique among an area's tracked metrics, ignoring case: an archived one may share its successor's. */
export const LIFE_METRIC_NAME_UNIQUE_INDEX = 'uq_life_metrics_area_name';

/** A writer-defined measure in a Life ERP area: Happiness 1–5 each month, weight in kg each year. */
@Entity('life_metrics')
// A partial unique expression index (`area_id, lower(name)` while tracked) TypeORM cannot describe; the migration builds it.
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
  /** A rating's step, the gap between two values of its scale (0.5 for halves); null for whole steps. */
  @Column({ type: 'numeric', precision: 10, scale: 4, nullable: true })
  step: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  unit: string | null;

  /** A rating's words for some of its values, by value; a choice's options, by their key. */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  labels: LifeMetricLabel[];

  /** The writer's scale preset a rating takes its range and words from; null for a scale of its own. */
  @Column({ name: 'scale_id', type: 'integer', nullable: true })
  scaleId: number | null;

  /** `YYYY-MM-DD`, the first day it is tracked; null for no start. Its periods before it do not count as missing. */
  @Column({ name: 'starts_on', type: 'date', nullable: true })
  startsOn: string | null;

  /** `YYYY-MM-DD`, the last day it is tracked; null while it goes on. */
  @Column({ name: 'ends_on', type: 'date', nullable: true })
  endsOn: string | null;

  /** The life era its dates come from, kept in step with it; null for dates of its own. */
  @Column({ name: 'era_id', type: 'integer', nullable: true })
  eraId: number | null;

  /** The metric it succeeds, redefined as this one (archived, with its values); null for none. */
  @Column({ name: 'replaces_metric_id', type: 'integer', nullable: true })
  replacesMetricId: number | null;

  @Column({ type: 'integer', default: 0 })
  position: number;

  /** A counter's tags: it counts the entries carrying one of them (as written, like an area's tags); empty otherwise. */
  @Column({ name: 'counter_tags', type: 'text', array: true, default: () => "'{}'" })
  counterTags: string[];

  /** A counter's people (the writer's `people` rows): it counts the entries mentioning one of them; empty otherwise. */
  @Column({ name: 'counter_person_ids', type: 'integer', array: true, default: () => "'{}'" })
  counterPersonIds: number[];

  /** A counter's groups of people, by name (ignoring case): it counts the entries mentioning someone in one of them. */
  @Column({ name: 'counter_groups', type: 'text', array: true, default: () => "'{}'" })
  counterGroups: string[];

  /**
   * A formula metric's formula (ADR 0031), with its references by id (`{12} / {7} * 100`); null for the other types. The
   * metrics it reads are also in `life_metric_inputs`, which refuses loops and keeps an input from going while it is read.
   */
  @Column({ type: 'varchar', length: 1000, nullable: true })
  formula: string | null;

  /** How a daily or weekly metric's values roll up into months and years; null for none, and always for the others. */
  @Column({ type: 'varchar', length: 10, nullable: true })
  rollup: LifeMetricRollup | null;

  /** A log metric's log, in any of the writer's areas: its items feed the metric's periods. Null for the other types. */
  @Column({ name: 'log_id', type: 'integer', nullable: true })
  logId: number | null;

  /** The number or amount field of `logId` a log metric sums; null to count the items (and for the other types). */
  @Column({ name: 'log_field_id', type: 'integer', nullable: true })
  logFieldId: number | null;

  /** Optional choice or yes/no field of `logId` used to narrow which items feed the metric; null for all items. */
  @Column({ name: 'log_filter_field_id', type: 'integer', nullable: true })
  logFilterFieldId: number | null;

  /** Option key (or 0/1 for yes/no) matched against `logFilterFieldId`; set iff `logFilterFieldId` is set. */
  @Column({ name: 'log_filter_value', type: 'integer', nullable: true })
  logFilterValue: number | null;

  /**
   * The value each period aims for (ADR 0029 › Goals, targets and habits): at least it when higher is better, at most it
   * when lower is; null for none, and always for yes or no, a choice, a text and a metric where neither way is better.
   */
  @Column({ type: 'numeric', precision: 20, scale: 6, nullable: true })
  target: string | null;

  /** Whether a daily or weekly yes or no metric is a habit, checked off on the goals page with its streak. */
  @Column({ type: 'boolean', default: false })
  habit: boolean;

  /**
   * The days of the week (ISO: 1 for Monday to 7 for Sunday) the writer's typical week plans it on: a daily yes or no on
   * those days, or a number of days counted weekly or less often (as many as those days in each period). Empty for none.
   */
  @Column({ name: 'planned_days', type: 'smallint', array: true, default: () => "'{}'" })
  plannedDays: number[];

  /**
   * How much it counts in its area's score (ADR 0029 › Area scores and dashboards), from 0 (left out) to 10; 1 unless
   * the writer says otherwise. Only a metric on a scale with a better way has a score to count.
   */
  @Column({ name: 'score_weight', type: 'smallint', default: 1 })
  scoreWeight: number;

  /** Whether the periodic check-in asks for it; on unless the writer turns it off. Never for a counter, a formula or a log metric. */
  @Column({ name: 'check_in', type: 'boolean', default: true })
  checkIn: boolean;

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
