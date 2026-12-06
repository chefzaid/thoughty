import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hideLockedEntriesSql } from '@/common/content-lock';
import { entryInDiarySql } from '@/common/entry-diaries';
import { plainExcerpt } from '@/common/utils/plain-excerpt.util';
import { LifeArea } from '@/database/entities';
import { LifeAreaEntriesResponseDto } from './dto';
import { LifeAreasService } from './life-areas.service';

/** Characters of an entry's text an area shows, after its title. */
const EXCERPT_LENGTH = 160;
/** How many entries an area shows when the request names no number. */
const DEFAULT_LIMIT = 10;

interface EntryRow {
  id: number;
  date: string;
  title: string | null;
  content: string;
  tags: string[];
  diaryId: number | null;
}

/**
 * The entries an area shows next to its metrics (ADR 0029 › Links and check-ins): the writer's own entries homed or
 * shown in the area's diary, or carrying one of its tags. Like the journal's filters, it leaves out the recycle bin,
 * sealed time capsules and, unless the request is unlocked, locked entries.
 */
@Injectable()
export class LifeAreaEntriesService {
  constructor(
    @InjectRepository(LifeArea)
    private readonly areaRepository: Repository<LifeArea>,
    private readonly areas: LifeAreasService,
  ) {}

  async list(userId: number, areaId: number, limit = DEFAULT_LIMIT): Promise<LifeAreaEntriesResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    const tags = area.tags ?? [];
    if (area.diaryId === null && tags.length === 0) return { entries: [], hasMore: false };
    const rows = (await this.areaRepository.query(
      `SELECT e.id, to_char(e.date, 'YYYY-MM-DD') AS date, e.title, e.content, e.tags, e.diary_id AS "diaryId"
         FROM entries e
        WHERE e.user_id = $1 AND e.deleted_at IS NULL AND e.sealed_until IS NULL${hideLockedEntriesSql(userId)}
          AND (($2::int IS NOT NULL AND ${entryInDiarySql('e', '$2::int')}) OR e.tags && $3::text[])
        ORDER BY e.date DESC, e.index DESC, e.id DESC
        LIMIT $4`,
      [userId, area.diaryId, tags, limit + 1],
    )) as EntryRow[];
    return {
      entries: rows.slice(0, limit).map((row) => ({
        id: row.id,
        date: row.date,
        title: row.title,
        excerpt: plainExcerpt(row.content, EXCERPT_LENGTH),
        tags: row.tags,
        diaryId: row.diaryId,
      })),
      hasMore: rows.length > limit,
    };
  }
}
