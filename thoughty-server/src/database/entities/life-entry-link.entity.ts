import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Entry } from './entry.entity';
import { LifeArea } from './life-area.entity';
import { LifeLogItem } from './life-log-item.entity';
import { LifeMetric, type LifeMetricFrequency } from './life-metric.entity';

/**
 * A journal entry written about one period of a Life ERP metric (a note on a value, ADR 0029 › Links and check-ins),
 * about a log item (a trip, a book; slice 8), or about one period of an area as a whole (not tied to one metric):
 * exactly one of the three (`chk_life_entry_links_target`). The entry keeps its diary's privacy and lock; the link
 * goes with either side.
 */
@Entity('life_entry_links')
@Unique('uq_life_entry_links_metric_period_entry', ['metricId', 'periodStart', 'entryId'])
@Index('idx_life_entry_links_entry', ['entryId'])
export class LifeEntryLink {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'entry_id', type: 'integer' })
  entryId: number;

  /** The metric whose value it is a note on; null for a link to a log item. */
  @Column({ name: 'metric_id', type: 'integer', nullable: true })
  metricId: number | null;

  /** `YYYY-MM-DD`, the first day of the period, as `life_metric_values` keeps it; null for a link to a log item. */
  @Column({ name: 'period_start', type: 'date', nullable: true })
  periodStart: string | null;

  /** The log item the entry is about; null for a note on a value or area period. */
  @Column({ name: 'log_item_id', type: 'integer', nullable: true })
  logItemId: number | null;

  /** The area whose period the entry is a note on (not tied to one metric); null for a metric or log item link. */
  @Column({ name: 'area_id', type: 'integer', nullable: true })
  areaId: number | null;

  /** The period frequency (`day`..`year`) for an area-period note; null for a metric or log item link. */
  @Column({ type: 'varchar', length: 10, nullable: true })
  frequency: LifeMetricFrequency | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;

  @ManyToOne(() => LifeMetric, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'metric_id' })
  metric: LifeMetric | null;

  @ManyToOne(() => LifeLogItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'log_item_id' })
  logItem: LifeLogItem | null;

  @ManyToOne(() => LifeArea, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'area_id' })
  area: LifeArea | null;
}
