import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hideLockedEntriesSql } from '@/common/content-lock';
import { apiError } from '@/common/errors';
import { plainExcerpt } from '@/common/utils/plain-excerpt.util';
import { LifeEvent, type LifeEventImpact } from '@/database/entities';
import { LIFE_EVENT_LIMIT, LIFE_EVENT_PHOTOS, LifeEventListResponseDto, LifeEventResponseDto, SetLifeEventDto } from './dto';
import { lockList } from './life-writes';

/** Characters of an entry's text an event shows, after its title. */
const EXCERPT_LENGTH = 200;

interface EventRow {
  id: number;
  entryId: number;
  date: string;
  title: string | null;
  content: string;
  areaId: number | null;
  impact: LifeEventImpact;
  photos: LifeEventResponseDto['photos'];
}

/**
 * The writer's life events (ADR 0029 › Life timeline, events and state spans): journal entries marked with the area they
 * belong to and their impact. The entry stays the event, so its day, title, words and photos are read from it, never
 * copied: the list leaves out entries in the recycle bin, sealed time capsules and, unless the request is unlocked,
 * locked entries, as the journal does. A writer marks `LIFE_EVENT_LIMIT` entries at most.
 */
@Injectable()
export class LifeEventsService {
  constructor(
    @InjectRepository(LifeEvent)
    private readonly eventRepository: Repository<LifeEvent>,
  ) {}

  async list(userId: number): Promise<LifeEventListResponseDto> {
    return { events: await this.read(userId, null), limit: LIFE_EVENT_LIMIT };
  }

  /**
   * Marks one of the writer's entries as a life event, or changes its mark; the area is one of theirs, or none. An entry in
   * the recycle bin or a sealed time capsule is not one to mark (`404 ENTRY_NOT_FOUND`).
   */
  async set(userId: number, entryId: number, dto: SetLifeEventDto): Promise<LifeEventResponseDto> {
    const areaId = dto.areaId ?? null;
    const entries = (await this.eventRepository.query(
      'SELECT id FROM entries WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL AND sealed_until IS NULL',
      [entryId, userId],
    )) as unknown[];
    if (entries.length === 0) throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    if (areaId !== null) {
      const areas = (await this.eventRepository.query('SELECT id FROM life_areas WHERE id = $1 AND user_id = $2', [areaId, userId])) as unknown[];
      if (areas.length === 0) throw apiError(NotFoundException, 'LIFE_AREA_NOT_FOUND');
    }
    await this.eventRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_events', userId);
      const repository = manager.getRepository(LifeEvent);
      const existing = await repository.findOne({ where: { entryId, userId } });
      if (existing) {
        await repository.update({ id: existing.id }, { areaId, impact: dto.impact });
        return;
      }
      if (await repository.count({ where: { userId } }) >= LIFE_EVENT_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_EVENT_LIMIT_REACHED', `Life event limit reached (${LIFE_EVENT_LIMIT})`);
      }
      await repository.insert({ userId, entryId, areaId, impact: dto.impact });
    });
    const [event] = await this.read(userId, entryId, false);
    return event!;
  }

  /** Takes the mark off an entry; the entry stays as it is. */
  async unset(userId: number, entryId: number): Promise<{ success: boolean }> {
    const result = await this.eventRepository.delete({ entryId, userId });
    if (!result.affected) throw apiError(NotFoundException, 'LIFE_EVENT_NOT_FOUND');
    return { success: true };
  }

  /** The events with their entry, the earliest first; one entry's alone (`entryId`), read whatever its lock when `hide` is false. */
  private async read(userId: number, entryId: number | null, hide = true): Promise<LifeEventResponseDto[]> {
    const rows = (await this.eventRepository.query(
      `SELECT v.id, v.entry_id AS "entryId", to_char(e.date, 'YYYY-MM-DD') AS date, e.title, e.content,
              v.area_id AS "areaId", v.impact,
              COALESCE((SELECT json_agg(p ORDER BY p.id) FROM (
                SELECT a.id, a.stored_filename AS "storedFilename", a.original_filename AS "originalFilename"
                  FROM attachments a WHERE a.entry_id = e.id AND a.mimetype LIKE 'image/%' ORDER BY a.id LIMIT ${LIFE_EVENT_PHOTOS}) p), '[]') AS photos
         FROM life_events v JOIN entries e ON e.id = v.entry_id
        WHERE v.user_id = $1 AND e.user_id = $1 AND e.deleted_at IS NULL AND e.sealed_until IS NULL
          AND ($2::int IS NULL OR v.entry_id = $2)${hide ? hideLockedEntriesSql(userId) : ''}
        ORDER BY e.date, e.index, e.id`,
      [userId, entryId],
    )) as EventRow[];
    return rows.map((row) => ({
      id: row.id,
      entryId: row.entryId,
      date: row.date,
      title: row.title,
      excerpt: plainExcerpt(row.content, EXCERPT_LENGTH),
      areaId: row.areaId,
      impact: Number(row.impact) as LifeEventImpact,
      photos: row.photos,
    }));
  }
}
