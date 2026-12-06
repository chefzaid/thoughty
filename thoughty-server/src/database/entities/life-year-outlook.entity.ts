import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LifeArea } from './life-area.entity';
import { User } from './user.entity';

/**
 * What the writer hoped for a year and meant to do with it (ADR 0029 › The year's outlook and intentions), for one of
 * their areas or their life as a whole (`areaId` null): a hope from 0 to 10, on the area scores' scale, and intentions
 * in their own words, compared at the year's end with the score the year got. One per year and area; it goes with the
 * account and with its area.
 */
@Entity('life_year_outlooks')
export class LifeYearOutlook {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'smallint' })
  year: number;

  @Column({ name: 'area_id', type: 'integer', nullable: true })
  areaId: number | null;

  @Column({ type: 'smallint', nullable: true })
  hope: number | null;

  @Column({ type: 'varchar', length: 2000, nullable: true })
  intention: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => LifeArea, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'area_id' })
  area: LifeArea | null;
}
