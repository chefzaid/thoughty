import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';
import { Entry } from './entry.entity';
import { LifeArea } from './life-area.entity';
import { User } from './user.entity';

/** How a life event weighed on the writer: -2 (very hard) to 2 (very good), 0 for neither. */
export type LifeEventImpact = -2 | -1 | 0 | 1 | 2;

/**
 * A journal entry the writer marked as a life event (ADR 0029 › Life timeline, events and state spans): the entry stays
 * the event, with its day, title, words and photos; the mark adds the area it belongs to (or none) and its impact. It
 * goes with the entry and with the account; deleting the area keeps the event without one.
 */
@Entity('life_events')
@Unique('uq_life_events_entry', ['entryId'])
@Index('idx_life_events_user', ['userId'])
export class LifeEvent {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ name: 'entry_id', type: 'integer' })
  entryId: number;

  @Column({ name: 'area_id', type: 'integer', nullable: true })
  areaId: number | null;

  @Column({ type: 'smallint' })
  impact: LifeEventImpact;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;

  @ManyToOne(() => LifeArea, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'area_id' })
  area: LifeArea | null;
}
