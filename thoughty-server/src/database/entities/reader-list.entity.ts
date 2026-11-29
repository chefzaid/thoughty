import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';

/** The unique index on a writer's list names, whatever their case; an expression index, so named here. */
export const READER_LIST_NAME_UNIQUE_INDEX = 'uq_reader_lists_user_name';

/**
 * A named list of a writer's approved followers ("Family"), to share an entry with all of them at once. Entries
 * keep it by reference (`entry_reader_lists`): its members now are who reads them.
 */
@Entity('reader_lists')
@Index(READER_LIST_NAME_UNIQUE_INDEX, { synchronize: false })
export class ReaderList {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: 60 })
  name: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
