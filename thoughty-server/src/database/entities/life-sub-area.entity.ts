import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LifeArea } from './life-area.entity';

/** Sub-area names are unique per area, ignoring case. */
export const LIFE_SUB_AREA_NAME_UNIQUE_INDEX = 'uq_life_sub_areas_area_name';

/** A group of metrics inside a Life ERP area (Socials › Friends); deleting it leaves its metrics in the area. */
@Entity('life_sub_areas')
// A unique expression index (`area_id, lower(name)`) TypeORM cannot describe; the migration builds it.
@Index(LIFE_SUB_AREA_NAME_UNIQUE_INDEX, { synchronize: false })
export class LifeSubArea {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'area_id', type: 'integer' })
  areaId: number;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'integer', default: 0 })
  position: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => LifeArea, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'area_id' })
  area: LifeArea;
}
