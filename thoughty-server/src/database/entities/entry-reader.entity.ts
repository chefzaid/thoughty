import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Entry } from './entry.entity';
import { User } from './user.entity';

/** A writer an entry shared with selected people was shared with, chosen one by one. */
@Entity('entry_readers')
@Index('idx_entry_readers_reader', ['readerId'])
export class EntryReader {
  @PrimaryColumn({ name: 'entry_id', type: 'integer' })
  entryId: number;

  @PrimaryColumn({ name: 'reader_id', type: 'integer' })
  readerId: number;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reader_id' })
  reader: User;
}
