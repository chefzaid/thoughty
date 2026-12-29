import { BadRequestException, NotFoundException } from '@nestjs/common';
import { In, type Repository } from 'typeorm';
import { isEntryLocked, isEntryWithheld } from '@/common/content-lock';
import { apiError } from '@/common/errors';
import { FeatureFlagsService } from '@/common/feature-flags';
import { sanitizeString } from '@/common/utils';
import { Entry } from '@/database/entities';
import { EntryAudienceService } from '@/modules/audiences/entry-audience.service';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import type { BulkOperationDto } from './dto';
import { announcePublished, assertMayPublish, isShared } from './entry-publishing';

export interface BulkEntryContext {
  readonly entryRepository: Repository<Entry>;
  readonly featureFlags: FeatureFlagsService;
  readonly audiences: EntryAudienceService;
  readonly sharedDiaries: SharedDiaryAccessService;
}

/** Re-numbers one or more days' entries 1, 2, 3… in one read and one batch write. */
export async function renumberDays(
  entryRepository: Repository<Entry>,
  userId: number,
  dates: string[],
): Promise<void> {
  if (dates.length === 0) return;
  const singleDate = dates.length === 1;
  const remaining = await entryRepository.find({
    where: singleDate ? { userId, date: dates[0] } : { userId, date: In(dates) },
    order: singleDate ? { index: 'ASC' } : { date: 'ASC', index: 'ASC' },
  });
  const nextByDate = new Map<string, number>();
  const changed: Entry[] = [];
  for (const entry of remaining) {
    const nextIndex = (nextByDate.get(entry.date) ?? 0) + 1;
    nextByDate.set(entry.date, nextIndex);
    if (entry.index !== nextIndex) {
      entry.index = nextIndex;
      changed.push(entry);
    }
  }
  if (changed.length > 0) {
    await entryRepository.save(changed);
  }
}

export async function executeBulkEntryOperation(
  ctx: BulkEntryContext,
  userId: number,
  dto: BulkOperationDto,
): Promise<{ success: boolean; affectedCount: number }> {
  const entries = await ctx.entryRepository.find({ where: { userId, id: In(dto.ids) } });

  if (entries.length === 0) {
    throw apiError(NotFoundException, 'ENTRIES_NOT_FOUND');
  }

  const validIds = entries.map((entry) => entry.id);
  // Sealed time capsules, and locked entries the request may not read, keep their tags, diary and privacy
  const openEntries = entries.filter((entry) => !entry.sealedUntil && !isEntryWithheld(entry));
  const publishable = isShared(dto.visibility) ? openEntries.filter((entry) => !isEntryLocked(entry)) : openEntries;

  switch (dto.action) {
    case 'delete':
      return bulkDelete(ctx.entryRepository, userId, entries, validIds);
    case 'visibility':
      return bulkUpdateVisibility(ctx, userId, publishable, dto);
    case 'tags':
      return bulkAddTags(ctx.entryRepository, openEntries, dto.tags);
    case 'move':
      return bulkMove(ctx, userId, openEntries.map((entry) => entry.id), dto.diaryId);
    case 'archive':
      return bulkUpdateArchived(ctx.entryRepository, userId, validIds, dto.isArchived);
    default:
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Invalid action');
  }
}

async function bulkDelete(
  entryRepository: Repository<Entry>,
  userId: number,
  entries: Entry[],
  validIds: number[],
): Promise<{ success: boolean; affectedCount: number }> {
  const affectedDates = [...new Set(entries.map((entry) => entry.date))];

  await entryRepository.softDelete({ id: In(validIds), userId });
  await renumberDays(entryRepository, userId, affectedDates);

  return { success: true, affectedCount: validIds.length };
}

/** Every entry takes the visibility, and with `selected` the same audience (required), saved after it. */
async function bulkUpdateVisibility(
  ctx: BulkEntryContext,
  userId: number,
  entries: Entry[],
  { visibility, audience }: BulkOperationDto,
): Promise<{ success: boolean; affectedCount: number }> {
  const validIds = entries.map((entry) => entry.id);
  if (!visibility) {
    throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Visibility value is required');
  }
  await assertMayPublish({ featureFlags: ctx.featureFlags, runner: ctx.entryRepository, userId }, visibility);
  const anySelected = visibility !== 'selected' && entries.some((entry) => entry.visibility === 'selected');
  const plan = await ctx.audiences.plan(userId, visibility, audience, anySelected ? 'selected' : undefined);

  if (validIds.length > 0) {
    await ctx.entryRepository.update({ id: In(validIds), userId }, { visibility });
    await ctx.audiences.apply(validIds, plan);
    const after = entries.map(({ id, isArchived }) => ({ id, visibility, isArchived }));
    await announcePublished(ctx.entryRepository, userId, after, entries);
  }
  return { success: true, affectedCount: validIds.length };
}

async function bulkAddTags(
  entryRepository: Repository<Entry>,
  entries: Entry[],
  tags?: string[],
): Promise<{ success: boolean; affectedCount: number }> {
  if (!tags) {
    throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Tags are required');
  }

  const sanitizedTags = tags.map((tag: string) => sanitizeString(tag.trim()).substring(0, 50));

  for (const entry of entries) {
    const mergedTags = [...new Set([...entry.tags, ...sanitizedTags])];
    entry.tags = mergedTags.slice(0, 20);
  }
  if (entries.length > 0) {
    await entryRepository.save(entries);
  }

  return { success: true, affectedCount: entries.length };
}

async function bulkMove(
  ctx: BulkEntryContext,
  userId: number,
  validIds: number[],
  diaryId?: number,
): Promise<{ success: boolean; affectedCount: number }> {
  if (diaryId === undefined || diaryId === null) {
    throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Diary ID is required');
  }

  if (!(await ctx.sharedDiaries.canWriteIn(userId, diaryId))) {
    throw apiError(NotFoundException, 'DIARY_NOT_FOUND', 'Target diary not found');
  }

  if (validIds.length > 0) {
    await ctx.entryRepository.update({ id: In(validIds), userId }, { diaryId });
  }
  return { success: true, affectedCount: validIds.length };
}

async function bulkUpdateArchived(
  entryRepository: Repository<Entry>,
  userId: number,
  validIds: number[],
  isArchived?: boolean,
): Promise<{ success: boolean; affectedCount: number }> {
  if (typeof isArchived !== 'boolean') {
    throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Archive value is required');
  }

  await entryRepository.update({ id: In(validIds), userId }, { isArchived });
  return { success: true, affectedCount: validIds.length };
}
