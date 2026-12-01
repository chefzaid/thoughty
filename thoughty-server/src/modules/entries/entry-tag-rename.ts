import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { sanitizeString } from '@/common/utils';
import type { Entry } from '@/database/entities';

type TagChange = { success: boolean; affectedCount: number };

function sanitizeTagName(tag?: string | null): string {
  return sanitizeString(String(tag ?? '').trim()).substring(0, 50);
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
  if (entries.length === 0) {
    throw apiError(NotFoundException, 'TAG_NOT_FOUND');
  }

  for (const entry of entries) {
    entry.tags = [...new Set(entry.tags.map((tag) => (tag === sourceTag ? targetTag : tag)))].slice(0, 20);
    await entryRepository.save(entry);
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
  for (const entry of entries) {
    entry.tags = entry.tags.filter((current) => current !== targetTag);
    await entryRepository.save(entry);
  }

  return { success: true, affectedCount: countOutsideBin(entries) };
}
