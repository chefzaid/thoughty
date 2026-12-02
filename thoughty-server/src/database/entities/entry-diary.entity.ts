import { CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Diary } from './diary.entity';
import { Entry } from './entry.entity';

/** At most this many other diaries an entry is shown in, besides its home (ADR 0027). */
export const ENTRY_EXTRA_DIARY_LIMIT = 10;

/**
 * Another diary an entry is shown in, besides its home (`entries.diary_id`), never a copy (ADR 0027). The home's
 * settings (visibility, AI mode, lock, sharing) apply wherever the entry shows. The database drops a link to the
 * entry's home, the links of an entry that changes hands, and those of a co-writer whose membership ends.
 */
@Entity('entry_diaries')
@Index('idx_entry_diaries_diary', ['diaryId', 'entryId'])
export class EntryDiary {
  @PrimaryColumn({ name: 'entry_id', type: 'integer' })
  entryId: number;

  @PrimaryColumn({ name: 'diary_id', type: 'integer' })
  diaryId: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Entry, (entry) => entry.extraDiaries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: Entry;

  @ManyToOne(() => Diary, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'diary_id' })
  diary: Diary;
}
