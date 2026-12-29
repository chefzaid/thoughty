import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';

/** A named date range of the writer's life ("University"); eras may overlap. */
@Entity('life_eras')
export class LifeEra {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  /** `YYYY-MM-DD`, the first day of the era. */
  @Column({ name: 'start_date', type: 'date' })
  startDate: string;

  /** `YYYY-MM-DD`, the last day of the era; null while it is still going on. */
  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate: string | null;

  /** `#RRGGBB` in capitals, or null. */
  @Column({ type: 'varchar', length: 7, nullable: true })
  color: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  emoji: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;

  /** The Life tracking area the era belongs to, for a state span shown on its charts; null for none. */
  @Column({ name: 'area_id', type: 'integer', nullable: true })
  areaId: number | null;

  /** The state the era is, such as In a relationship or Employed, which formulas measure with `share`; null for none. */
  @Column({ type: 'varchar', length: 50, nullable: true })
  state: string | null;

  /** Optional 1–5 quality rating for the era or state span (e.g. a relationship or living arrangement); null for none. */
  @Column({ type: 'smallint', nullable: true })
  rating: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
