import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Entry, TIME_OF_DAY_TRANSFORMER } from './entry.entity';
import { User } from './user.entity';

@Entity('entry_revisions')
@Index('idx_entry_revisions_edited_by', ['editedBy'])
export class EntryRevision {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'entry_id' })
  entryId: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @Column({ type: 'varchar', length: 10 })
  date: string;

  @Column({ name: 'time_of_day', type: 'time', precision: 0, nullable: true, transformer: TIME_OF_DAY_TRANSFORMER })
  timeOfDay: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  title: string | null;

  @Column({ type: 'smallint', nullable: true })
  mood: number | null;

  @Column('text', { array: true, default: [] })
  feelings: string[];

  @Column({ type: 'varchar', length: 20, default: 'plaintext' })
  format: string;

  @Column({ type: 'varchar', length: 20, default: 'private' })
  visibility: string;

  /**
   * Who made the edit that replaced this version: the entry's writer, or in a shared diary any of its members; null
   * once that account is gone.
   */
  @Column({ name: 'edited_by', type: 'integer', nullable: true })
  editedBy: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'edited_by' })
  editor?: User | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;
}
