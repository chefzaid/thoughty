import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Entry } from './entry.entity';
import { User } from './user.entity';

/**
 * The reflection entry a writer wrote at the end of a Life tracking check-in, kept with the writer's day of that check-in
 * (ADR 0029 › Counters, item links and reflections). The entry keeps its diary's privacy and lock; the row goes with
 * either the entry or the account.
 */
@Entity('life_check_in_reflections')
@Unique('uq_life_check_in_reflections_entry', ['entryId'])
@Index('idx_life_check_in_reflections_user_day', ['userId', 'day'])
export class LifeCheckInReflection {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ name: 'entry_id', type: 'integer' })
  entryId: number;

  /** `YYYY-MM-DD`, the writer's day of the check-in. */
  @Column({ type: 'date' })
  day: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;
}
