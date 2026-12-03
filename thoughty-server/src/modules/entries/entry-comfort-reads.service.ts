import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry } from '@/database/entities';
import { plainExcerpt } from '@/common/utils/plain-excerpt.util';
import type { ComfortReadsResponseDto, GetComfortReadsQueryDto } from './dto';
import { readableEntrySql } from '@/common/content-lock';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { entryAuthorOf } from './entry-author';

/** At most this many entries are offered at once. */
export const COMFORT_READS_LIMIT = 3;
/**
 * Tags that mark an entry written with gratitude, compared without case: the word itself (the same in
 * English and French), the English adjective, the French noun, and the Spanish noun and adjective.
 */
export const GRATITUDE_TAGS: readonly string[] = ['gratitude', 'grateful', 'reconnaissance', 'gratitud', 'agradecido', 'agradecida'];
/** Characters of the text read for an excerpt, and the length of the excerpt itself. */
const EXCERPT_SOURCE_LENGTH = 400;
const EXCERPT_LENGTH = 140;

interface ComfortRow {
  id: number | string;
  date: string;
  index: number | string;
  title: string | null;
  content_start: string | null;
  diary_id: number | string | null;
  user_id: number | string;
  by_former_member: boolean;
  author_username: string | null;
  author_avatar: string | null;
  former_id: number | string | null;
  former_username: string | null;
  former_avatar: string | null;
}

/** The writer columns of a picked row, as `entryAuthorOf` reads them from an entry. */
function rowWriter(row: ComfortRow): Entry {
  return {
    userId: Number(row.user_id),
    byFormerMember: row.by_former_member,
    user: { username: row.author_username, avatarUrl: row.author_avatar },
    formerAuthor: row.former_id === null ? null : { id: Number(row.former_id), username: row.former_username, avatarUrl: row.former_avatar },
  } as unknown as Entry;
}

/**
 * Comfort reads: after the writer records a very low mood, the web offers to reread a few entries they
 * kept as favorites or tagged with gratitude. PostgreSQL picks up to three of them with `ORDER BY random()
 * LIMIT 3`, so the picks are distinct, every candidate is equally likely, and only those rows (with the
 * start of their text) leave the database. Sealed time capsules, locked entries (unless the request is
 * unlocked) and the entry just written are never offered; entries in the recycle bin are left out by the entity's soft delete.
 * The other members' entries of the diaries shared with the writer are offered too, each saying who wrote it, under
 * the read scope of every journal-wide read (ADR 0026, slice 3): never another member's sealed or locked entry, a
 * blocked writer's, or one of a diary the writer left.
 *
 * The journal filters cannot express this in one request: they combine with AND (favorites *and* a tag),
 * and the random entry endpoint gives one ID per call without its text.
 */
@Injectable()
export class EntryComfortReadsService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  async pick(userId: number, { excludeId }: GetComfortReadsQueryDto): Promise<ComfortReadsResponseDto> {
    const scope = await this.sharedDiaries.readScope(userId);
    const shared = new Set(scope.sharedDiaryIds);
    const qb = this.entryRepository
      .createQueryBuilder('e')
      .select('e.id', 'id')
      .addSelect("TO_CHAR(e.date, 'YYYY-MM-DD')", 'date')
      .addSelect('e.index', 'index')
      .addSelect('e.title', 'title')
      .addSelect('LEFT(e.content, :excerptSource)', 'content_start')
      .addSelect('e.diary_id', 'diary_id')
      .addSelect('e.user_id', 'user_id')
      .addSelect('e.by_former_member', 'by_former_member')
      .addSelect('au.username', 'author_username')
      .addSelect('au.avatar_url', 'author_avatar')
      .addSelect('fa.id', 'former_id')
      .addSelect('fa.username', 'former_username')
      .addSelect('fa.avatar_url', 'former_avatar')
      .leftJoin('e.user', 'au')
      .leftJoin('e.formerAuthor', 'fa')
      .setParameter('excerptSource', EXCERPT_SOURCE_LENGTH)
      .where(scope.where, scope.parameters)
      .andWhere('e.sealed_until IS NULL')
      .andWhere(readableEntrySql(userId))
      .andWhere(
        '(e.is_favorite = true OR EXISTS (SELECT 1 FROM unnest(e.tags) AS tag WHERE lower(tag) IN (:...gratitudeTags)))',
        { gratitudeTags: GRATITUDE_TAGS },
      );
    if (excludeId) {
      qb.andWhere('e.id <> :excludeId', { excludeId });
    }

    const rows = await qb.orderBy('RANDOM()').limit(COMFORT_READS_LIMIT).getRawMany<ComfortRow>();
    return {
      entries: rows.map((row) => ({
        id: Number(row.id),
        date: row.date,
        index: Number(row.index),
        title: row.title ?? null,
        excerpt: plainExcerpt(row.content_start ?? '', EXCERPT_LENGTH),
        // Another writer's entry is reached only through a shared diary, its home or one it is shown in (ADR 0027)
        ...(row.by_former_member || Number(row.user_id) !== userId || (row.diary_id !== null && shared.has(Number(row.diary_id)))
          ? { author: entryAuthorOf(rowWriter(row), userId) }
          : {}),
      })),
    };
  }
}
