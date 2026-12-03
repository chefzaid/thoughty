import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import type { LifeMetricLabel } from './life-metric.entity';
import { User } from './user.entity';

/** Scale names are unique per writer, ignoring case. */
export const LIFE_SCALE_NAME_UNIQUE_INDEX = 'uq_life_scales_user_name';

/**
 * A writer's own rating scale (ADR 0029 › Scales and labels): a whole range with words for its values (1 = Abysmal …
 * 5 = Excellent), shared by every rating metric that points to it, so its words are edited in one place.
 */
@Entity('life_scales')
// A unique expression index (`user_id, lower(name)`) TypeORM cannot describe; the migration builds it.
@Index(LIFE_SCALE_NAME_UNIQUE_INDEX, { synchronize: false })
export class LifeScale {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ name: 'min_value', type: 'integer' })
  minValue: number;

  @Column({ name: 'max_value', type: 'integer' })
  maxValue: number;

  /** The words for some of its values, by value. */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  labels: LifeMetricLabel[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
