import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Entry } from './entry.entity';
import { LifeMetric } from './life-metric.entity';

/**
 * A journal entry written about one period of a Life ERP metric: a note on a value (ADR 0029 › Links and check-ins). The
 * entry keeps its diary's privacy and lock; the link goes with either side.
 */
@Entity('life_entry_links')
@Unique('uq_life_entry_links_metric_period_entry', ['metricId', 'periodStart', 'entryId'])
@Index('idx_life_entry_links_entry', ['entryId'])
export class LifeEntryLink {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'entry_id', type: 'integer' })
  entryId: number;

  @Column({ name: 'metric_id', type: 'integer' })
  metricId: number;

  /** `YYYY-MM-DD`, the first day of the period, as `life_metric_values` keeps it. */
  @Column({ name: 'period_start', type: 'date' })
  periodStart: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;

  @ManyToOne(() => LifeMetric, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'metric_id' })
  metric: LifeMetric;
}
