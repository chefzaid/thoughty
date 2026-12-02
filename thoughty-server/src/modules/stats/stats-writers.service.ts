import { entryInDiarySql } from '@/common/entry-diaries';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry, User } from '@/database/entities';
import { readableEntrySql } from '@/common/content-lock';
import type { StatsWriterDto } from './dto';
import { ENTRY_WORDS_SQL, statsScope } from './stats-sql';

/** Who wrote an entry: the co-writer who left it behind, or its writer. */
const WRITER_SQL = 'CASE WHEN e.by_former_member THEN e.former_author_id ELSE e.user_id END';

interface WriterRow {
  writer_id: number | string | null;
  former: boolean;
  username: string | null;
  avatar_url: string | null;
  entries: number | string;
  words: number | string;
}

/** The writers of a shared diary picked in Stats, and how much each wrote there that the reader may reach. */
@Injectable()
export class StatsWritersService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
  ) {}

  /** Most entries first; a member who left is listed apart from the owner whose entries theirs became. */
  async analyze(userId: number, diaryId: number, sharedDiaryIds: readonly number[]): Promise<StatsWriterDto[]> {
    const rows = await this.entryRepository
      .createQueryBuilder('e')
      .leftJoin(User, 'w', `w.id = ${WRITER_SQL}`)
      .select(WRITER_SQL, 'writer_id')
      .addSelect('e.by_former_member', 'former')
      .addSelect('w.username', 'username')
      .addSelect('w.avatar_url', 'avatar_url')
      .addSelect('COUNT(*)', 'entries')
      .addSelect(`COALESCE(SUM(${ENTRY_WORDS_SQL}) FILTER (WHERE e.sealed_until IS NULL), 0)`, 'words')
      .where(...statsScope('e', userId, sharedDiaryIds))
      .andWhere(readableEntrySql(userId))
      .andWhere(entryInDiarySql('e', ':diaryId'), { diaryId })
      .groupBy(WRITER_SQL)
      .addGroupBy('e.by_former_member')
      .addGroupBy('w.username')
      .addGroupBy('w.avatar_url')
      .orderBy('entries', 'DESC')
      .addOrderBy('username', 'ASC', 'NULLS LAST')
      .getRawMany<WriterRow>();

    return rows.map((row) => {
      const id = row.writer_id === null ? null : Number(row.writer_id);
      return {
        id,
        username: row.username,
        avatarUrl: row.avatar_url,
        you: !row.former && id === userId,
        formerMember: row.former,
        entries: Number(row.entries),
        words: Number(row.words),
      };
    });
  }
}
