import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Entry } from './entry.entity';
import { ReaderList } from './reader-list.entity';

/** A reader list an entry shared with selected people was shared with: its members now read the entry. */
@Entity('entry_reader_lists')
@Index('idx_entry_reader_lists_list', ['listId'])
export class EntryReaderList {
  @PrimaryColumn({ name: 'entry_id', type: 'integer' })
  entryId: number;

  @PrimaryColumn({ name: 'list_id', type: 'integer' })
  listId: number;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;

  @ManyToOne(() => ReaderList, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'list_id' })
  list: ReaderList;
}
