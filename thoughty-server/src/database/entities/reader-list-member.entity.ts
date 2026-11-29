import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { ReaderList } from './reader-list.entity';
import { User } from './user.entity';

/** One of the writers in a reader list. */
@Entity('reader_list_members')
@Index('idx_reader_list_members_member', ['memberId'])
export class ReaderListMember {
  @PrimaryColumn({ name: 'list_id', type: 'integer' })
  listId: number;

  @PrimaryColumn({ name: 'member_id', type: 'integer' })
  memberId: number;

  @ManyToOne(() => ReaderList, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'list_id' })
  list: ReaderList;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id' })
  member: User;
}
