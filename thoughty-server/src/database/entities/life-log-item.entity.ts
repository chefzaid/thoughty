import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LifeLog } from './life-log.entity';

/** Where an item stands: wished for, planned, under way, done, or given up. */
export const LIFE_LOG_ITEM_STATUSES = ['wishlist', 'planned', 'in_progress', 'done', 'abandoned'] as const;
export type LifeLogItemStatus = (typeof LIFE_LOG_ITEM_STATUSES)[number];

/** One event or thing of a log (ADR 0029 › Logs): a trip, a book, a purchase. */
@Entity('life_log_items')
@Index('idx_life_log_items_log_occurred', ['logId', 'occurredOn'])
export class LifeLogItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'log_id', type: 'integer' })
  logId: number;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 16, default: 'done' })
  status: LifeLogItemStatus;

  /** `YYYY-MM-DD`, the day it happened or began; null for a wish or a plan without a day yet. */
  @Column({ name: 'occurred_on', type: 'date', nullable: true })
  occurredOn: string | null;

  /** `YYYY-MM-DD`, the last day of an item that lasted (a trip); null for one day or while it goes on. */
  @Column({ name: 'ended_on', type: 'date', nullable: true })
  endedOn: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => LifeLog, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'log_id' })
  log: LifeLog;
}
