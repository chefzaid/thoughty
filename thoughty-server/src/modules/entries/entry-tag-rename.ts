import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { sanitizeString } from '@/common/utils';
import type { Entry } from '@/database/entities';

type TagChange = { success: boolean; affectedCount: number };

function sanitizeTagName(tag?: string | null): string {
  return sanitizeString(String(tag ?? '').trim()).substring(0, 50);
}

/**
 * Gives the writer's Life tracking log items carrying `tag` the same change (one tag concept across entries and logs):
 * renamed to `to` where it stands (dropped where the item has `to` already), or removed when `to` is null; how many.
 */
async function retagLifeItems(entryRepository: Repository<Entry>, userId: number, tag: string, to: string | null): Promise<number> {
  const changed = (await entryRepository.query(
    `UPDATE life_log_items i
        SET tags = CASE WHEN $3::text IS NULL OR $3 = ANY(i.tags) THEN array_remove(i.tags, $2) ELSE array_replace(i.tags, $2, $3) END
       FROM life_logs l
       JOIN life_areas a ON a.id = l.area_id AND a.user_id = $1
      WHERE l.id = i.log_id AND $2 = ANY(i.tags)
      RETURNING i.id`,
    [userId, tag, to],
  )) as unknown[];
  // TypeORM answers an UPDATE on PostgreSQL as [rows, count]
  const rows = changed.length === 2 && Array.isArray(changed[0]) && typeof changed[1] === 'number' ? (changed[0] as unknown[]) : changed;
  return rows.length;
}

function countOutsideBin(entries: Entry[]): number {
  return entries.filter((entry) => !entry.deletedAt).length;
}

/**
 * The writer's own entries carrying the tag, those in the recycle bin and in shared diaries included. Tags are each
 * writer's (ADR 0026): another member's entry of a shared diary keeps its tags, which that member renames in their own
 * tag manager, and anyone may still change them entry by entry.
 */
function entriesTagged(entryRepository: Repository<Entry>, userId: number, tag: string): Promise<Entry[]> {
  return entryRepository
    .createQueryBuilder('e')
    .withDeleted()
    .where('e.user_id = :userId', { userId })
    .andWhere(':tag = ANY(e.tags)', { tag })
    .getMany();
}

/**
 * Renames a tag on every entry of the writer. Entries in the recycle bin follow the rename too, so restoring one
 * never brings the old tag back; the count leaves them out.
 */
export async function renameEntryTag(
  entryRepository: Repository<Entry>,
  userId: number,
  oldTag: string,
  newTag: string,
): Promise<TagChange> {
  const sourceTag = sanitizeTagName(oldTag);
  const targetTag = sanitizeTagName(newTag);

  if (!sourceTag || !targetTag) {
    throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Both old and new tags are required');
  }

  if (sourceTag === targetTag) {
    throw apiError(BadRequestException, 'TAG_RENAME_SAME_NAME');
  }

  const entries = await entriesTagged(entryRepository, userId, sourceTag);
  const items = await retagLifeItems(entryRepository, userId, sourceTag, targetTag);
  if (entries.length === 0 && items === 0) {
    throw apiError(NotFoundException, 'TAG_NOT_FOUND');
  }

  for (const entry of entries) {
    entry.tags = [...new Set(entry.tags.map((tag) => (tag === sourceTag ? targetTag : tag)))].slice(0, 20);
  }
  if (entries.length > 0) {
    await entryRepository.save(entries);
  }

  return { success: true, affectedCount: countOutsideBin(entries) };
}

/** Takes a tag off every entry of the writer, those in the recycle bin included. */
export async function deleteEntryTag(entryRepository: Repository<Entry>, userId: number, tag: string): Promise<TagChange> {
  const targetTag = sanitizeTagName(tag);
  if (!targetTag) {
    throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Tag is required');
  }

  const entries = await entriesTagged(entryRepository, userId, targetTag);
  await retagLifeItems(entryRepository, userId, targetTag, null);
  for (const entry of entries) {
    entry.tags = entry.tags.filter((current) => current !== targetTag);
  }
  if (entries.length > 0) {
    await entryRepository.save(entries);
  }

  return { success: true, affectedCount: countOutsideBin(entries) };
}
