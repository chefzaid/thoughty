import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Entry, EntryRevision, Diary } from '@/database/entities';
import { sanitizeString } from '@/common/utils';
import { ConfigService } from '@/modules/config';
import { CreateEntryDto, UpdateEntryDto, BulkOperationDto, UpdateVisibilityDto } from './dto';
import { EntryAudienceService } from '@/modules/audiences/entry-audience.service';
import { EntryTaggingService } from './entry-tagging.service';
import { applyEntryDetails, writtenEntryDetails } from './entry-details';
import { EntryMentionsService } from './entry-mentions.service';
import { EntryInlineImagesService } from './entry-inline-images.service';
import { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { assertEntryNotSealed } from '@/modules/time-capsules/time-capsule.guard';
import { FeatureFlagsService } from '@/common/feature-flags';
import { deleteEntryTag, renameEntryTag } from './entry-tag-rename';
import {
  announcePublished,
  assertMayPublish,
  assertStaysPrivateWhileLocked,
  isShared,
  type PublishCheck,
} from './entry-publishing';
import { assertEntryUnlocked, isEntryLocked, isEntryWithheld } from '@/common/content-lock';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { EntryDiariesService } from '@/modules/entry-diaries/entry-diaries.service';
import { entryRevisionSnapshot, resolveMaxPinnedEntries } from './entry-snapshots';
import { sanitizeEntryTags } from './entry-tagging.service';

export { entryRevisionSnapshot, resolveMaxPinnedEntries } from './entry-snapshots';

@Injectable()
export class EntriesCommandService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(EntryRevision)
    private readonly revisionRepository: Repository<EntryRevision>,
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    private readonly entryTaggingService: EntryTaggingService,
    private readonly configService: ConfigService,
    private readonly entryMentions: EntryMentionsService,
    private readonly timeCapsules: TimeCapsuleService,
    private readonly inlineImages: EntryInlineImagesService,
    private readonly featureFlags: FeatureFlagsService,
    private readonly audiences: EntryAudienceService,
    private readonly sharedDiaries: SharedDiaryAccessService,
    private readonly entryDiaries: EntryDiariesService,
  ) {}

  /**
   * The entry the writer may work on: their own, or another member's in a diary shared with them (ADR 0026). Any
   * other answers as missing, so entries cannot be probed.
   */
  private async findWorkable(userId: number, id: number): Promise<Entry> {
    const entry =
      (await this.entryRepository.findOne({ where: { id, userId } })) ?? (await this.sharedDiaries.findMemberEntry(userId, id));
    if (!entry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    return entry;
  }

  async create(userId: number, dto: CreateEntryDto): Promise<{ success: boolean; entryId: number }> {
    await assertMayPublish(this.publishCheck(userId), dto.visibility);
    // A time capsule stays private, so it is shared with no one
    const audience = await this.audiences.plan(userId, dto.seal ? 'private' : dto.visibility ?? 'private', dto.audience);
    const targetDiaryId = await this.resolveTargetDiaryId(userId, dto.diaryId);
    const alsoIn = await this.entryDiaries.checkForNewEntry(userId, targetDiaryId ?? null, Boolean(dto.seal), dto.alsoInDiaryIds);
    const resolvedTags = await this.entryTaggingService.resolveSavedTags(userId, dto.text, dto.tags, targetDiaryId);
    const dateStr = dto.date || new Date().toISOString().split('T')[0];

    const countResult = await this.entryRepository.count({
      where: { userId, date: dateStr },
    });
    const nextIndex = countResult + 1;
    const format = dto.format || 'plain';
    const { content, placed } = await this.inlineImages.check(userId, { content: dto.text, format });

    // A new entry is numbered after the day's entries whatever its time, so existing links keep their targets
    const written = {
      userId,
      date: dateStr,
      index: nextIndex,
      ...writtenEntryDetails(dto),
      tags: resolvedTags,
      content,
      format,
      visibility: dto.visibility || 'private',
      diaryId: targetDiaryId,
    };
    const entry = dto.seal
      ? await this.timeCapsules.createSealed(userId, written, dto.seal)
      : await this.entryMentions.save(userId, written);
    await this.inlineImages.attachPlaced(userId, entry.id, placed);
    await this.entryDiaries.addToNewEntry(entry.id, alsoIn);
    await this.audiences.apply([entry.id], audience);
    await announcePublished(this.entryRepository, userId, [entry]);

    return { success: true, entryId: entry.id };
  }

  /** A requested diary must be the writer's or shared with them; without one, the entry goes to their default diary. */
  private async resolveTargetDiaryId(userId: number, diaryId?: number): Promise<number | undefined> {
    if (diaryId) {
      if (!(await this.sharedDiaries.canWriteIn(userId, diaryId))) {
        throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
      }
      return diaryId;
    }

    const defaultDiary = await this.diaryRepository.findOne({ where: { userId, isDefault: true } });
    return defaultDiary?.id;
  }

  /**
   * Edits the entry, keeping the version before in its history with who edited it. In a shared diary any member
   * edits any entry, while only its writer changes who reads it: another member's edit keeps its visibility and
   * audience, its writer's tags settings and people (ADR 0026).
   */
  async update(
    userId: number,
    id: number,
    dto: UpdateEntryDto,
  ): Promise<{ success: boolean; entry: Entry }> {
    const entry = await this.findWorkable(userId, id);
    const authorId = entry.userId;
    const byAuthor = authorId === userId;
    assertEntryNotSealed(entry);
    assertEntryUnlocked(entry);
    if (!byAuthor && dto.visibility !== undefined && dto.visibility !== entry.visibility) {
      throw apiError(ForbiddenException, 'SHARED_DIARY_AUTHOR_ONLY');
    }
    const visibility = byAuthor ? dto.visibility || 'private' : entry.visibility;
    assertStaysPrivateWhileLocked(entry, visibility);
    await assertMayPublish(this.publishCheck(userId), visibility, entry.visibility);
    const audience = byAuthor ? await this.audiences.plan(userId, visibility, dto.audience, entry.visibility) : null;

    const before = entryRevisionSnapshot(entry, userId);
    await this.revisionRepository.save(before);

    const resolvedTags = byAuthor
      ? await this.entryTaggingService.resolveSavedTags(userId, dto.text, dto.tags, entry.diaryId)
      : sanitizeEntryTags(dto.tags);
    const oldDate = entry.date;
    let newIndex = entry.index;

    if (oldDate !== dto.date) {
      const countResult = await this.entryRepository.count({
        where: { userId: authorId, date: dto.date },
      });
      newIndex = countResult + 1;
    }

    const format = dto.format || entry.format;
    const { content, placed } = await this.inlineImages.check(authorId, {
      content: dto.text,
      format,
      entryId: entry.id,
      previousContent: entry.content,
    });
    entry.content = content;
    // Where the entry was written is its writer's own: another member never sees nor changes it
    applyEntryDetails(entry, byAuthor ? dto : { ...dto, location: undefined });
    entry.tags = resolvedTags;
    entry.date = dto.date;
    entry.format = format;
    entry.visibility = visibility;
    entry.index = newIndex;

    const updated = await this.entryMentions.save(authorId, entry);
    await this.inlineImages.attachPlaced(authorId, entry.id, placed);
    if (audience) {
      await this.audiences.apply([entry.id], audience);
      await announcePublished(this.entryRepository, userId, [updated], [before]);
    }

    if (oldDate !== dto.date) {
      await this.renumberDays(authorId, [oldDate]);
    }

    return { success: true, entry: updated };
  }

  /**
   * Makes the entry private, public or shared with selected people. The visibility is saved before the readers, so
   * an entry is never shown to anyone its writer did not choose, even for a moment.
   */
  async updateVisibility(
    userId: number,
    id: number,
    visibility: UpdateVisibilityDto['visibility'],
    audience?: UpdateVisibilityDto['audience'],
  ): Promise<{ success: boolean; entry: Entry }> {
    const entry = await this.findWorkable(userId, id);
    if (entry.userId !== userId) {
      throw apiError(ForbiddenException, 'SHARED_DIARY_AUTHOR_ONLY');
    }
    assertEntryNotSealed(entry);
    assertStaysPrivateWhileLocked(entry, visibility);
    await assertMayPublish(this.publishCheck(userId), visibility, entry.visibility);
    const plan = await this.audiences.plan(userId, visibility, audience, entry.visibility);

    const before = { visibility: entry.visibility };
    entry.visibility = visibility;
    const updated = await this.entryRepository.save(entry);
    await this.audiences.apply([entry.id], plan);
    await announcePublished(this.entryRepository, userId, [updated], [before]);
    return { success: true, entry: updated };
  }

  async toggleFavorite(userId: number, id: number, isFavorite: boolean): Promise<{ success: boolean; entry: Entry }> {
    const entry = await this.findWorkable(userId, id);

    entry.isFavorite = isFavorite;
    const updated = await this.entryRepository.save(entry);
    return { success: true, entry: updated };
  }

  async toggleArchived(userId: number, id: number, isArchived: boolean): Promise<{ success: boolean; entry: Entry }> {
    const entry = await this.findWorkable(userId, id);

    entry.isArchived = isArchived;
    const updated = await this.entryRepository.save(entry);
    return { success: true, entry: updated };
  }

  async togglePinned(userId: number, id: number, isPinned: boolean): Promise<{ success: boolean; entry: Entry }> {
    const entry = await this.entryRepository.findOne({ where: { id, userId } });
    if (!entry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }

    if (isPinned && !entry.isPinned) {
      const maxPinnedEntries = await this.getMaxPinnedEntries(userId);
      const pinnedCount = await this.entryRepository.count({
        where: { userId, isPinned: true },
      });

      if (pinnedCount >= maxPinnedEntries) {
        throw apiError(BadRequestException, 'ENTRY_PIN_LIMIT_REACHED', `Pinned entry limit reached (${maxPinnedEntries})`);
      }
    }

    entry.isPinned = isPinned;
    const updated = await this.entryRepository.save(entry);
    return { success: true, entry: updated };
  }

  /**
   * Moves every entry in scope to the recycle bin; entries already there keep their deletion time. Of one diary, the
   * entries homed there go (from every diary they show in), and the others it shows are only taken out of it (ADR 0027).
   */
  async deleteAll(userId: number, diaryId?: number): Promise<{ success: boolean; deletedCount: number }> {
    let deleteQb = this.entryRepository
      .createQueryBuilder()
      .softDelete()
      .where('user_id = :userId', { userId })
      .andWhere('deleted_at IS NULL');

    if (diaryId) {
      deleteQb = deleteQb.andWhere('diary_id = :diaryId', { diaryId });
      await this.entryRepository.query(
        'DELETE FROM entry_diaries ed USING entries e WHERE ed.entry_id = e.id AND ed.diary_id = $1 AND e.user_id = $2',
        [diaryId, userId],
      );
    }

    const result = await deleteQb.execute();
    return { success: true, deletedCount: result.affected || 0 };
  }

  /**
   * Moves the entry to the recycle bin and closes the gap it leaves in its writer's day. In a shared diary any member
   * deletes any entry; it waits in the bin of every member of the diary.
   */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const entry = await this.findWorkable(userId, id);

    await this.entryRepository.softDelete({ id, userId: entry.userId });
    await this.renumberDays(entry.userId, [entry.date]);
    return { success: true };
  }

  async bulkOperation(userId: number, dto: BulkOperationDto): Promise<{ success: boolean; affectedCount: number }> {
    const entries = await this.entryRepository.find({ where: { userId, id: In(dto.ids) } });

    if (entries.length === 0) {
      throw apiError(NotFoundException, 'ENTRIES_NOT_FOUND');
    }

    const validIds = entries.map((entry) => entry.id);
    // Sealed time capsules, and locked entries the request may not read, keep their tags, diary and privacy
    const openEntries = entries.filter((entry) => !entry.sealedUntil && !isEntryWithheld(entry));
    const publishable = isShared(dto.visibility) ? openEntries.filter((entry) => !isEntryLocked(entry)) : openEntries;

    switch (dto.action) {
      case 'delete':
        return this.bulkDelete(userId, entries, validIds);
      case 'visibility':
        return this.bulkUpdateVisibility(userId, publishable, dto);
      case 'tags':
        return this.bulkAddTags(openEntries, dto.tags);
      case 'move':
        return this.bulkMove(userId, openEntries.map((entry) => entry.id), dto.diaryId);
      case 'archive':
        return this.bulkUpdateArchived(userId, validIds, dto.isArchived);
      default:
        throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Invalid action');
    }
  }

  renameTag(userId: number, oldTag: string, newTag: string): Promise<{ success: boolean; affectedCount: number }> {
    return renameEntryTag(this.entryRepository, userId, oldTag, newTag);
  }

  deleteTag(userId: number, tag: string): Promise<{ success: boolean; affectedCount: number }> {
    return deleteEntryTag(this.entryRepository, userId, tag);
  }

  /**
   * Puts the listed entries of a day in the given order. They trade the same-day indexes they
   * already hold, so listing only some of the day's entries (those without a time, whose order is
   * manual) leaves the others' indexes alone. Entries with a time still show in time order.
   */
  async reorderEntries(userId: number, date: string, orderedIds: number[]): Promise<{ success: boolean }> {
    const entries = await this.entryRepository.find({
      where: { userId, date },
      order: { index: 'ASC' },
    });

    const entryMap = new Map(entries.map((entry) => [entry.id, entry]));
    const uniqueIds = [...new Set(orderedIds)];

    for (const id of uniqueIds) {
      if (!entryMap.has(id)) {
        throw apiError(BadRequestException, 'ENTRY_NOT_FOUND', `Entry ${id} not found for this date`);
      }
    }

    const reordered = uniqueIds.map((id) => entryMap.get(id) as Entry);
    const indexes = reordered.map((entry) => entry.index).sort((left, right) => left - right);

    const changed: Entry[] = [];
    for (const [position, entry] of reordered.entries()) {
      if (entry.index !== indexes[position]) {
        entry.index = indexes[position];
        changed.push(entry);
      }
    }
    if (changed.length > 0) {
      await this.entryRepository.save(changed);
    }

    return { success: true };
  }

  async deleteRevision(userId: number, entryId: number, revisionId: number): Promise<{ success: boolean }> {
    const revision = await this.revisionRepository.findOne({
      where: { id: revisionId, entryId, userId },
    });

    if (!revision) {
      throw apiError(NotFoundException, 'ENTRY_REVISION_NOT_FOUND');
    }

    await this.revisionRepository.remove(revision);
    return { success: true };
  }

  private async bulkDelete(
    userId: number,
    entries: Entry[],
    validIds: number[],
  ): Promise<{ success: boolean; affectedCount: number }> {
    const affectedDates = [...new Set(entries.map((entry) => entry.date))];

    await this.entryRepository.softDelete({ id: In(validIds), userId });
    await this.renumberDays(userId, affectedDates);

    return { success: true, affectedCount: validIds.length };
  }

  /** Every entry takes the visibility, and with `selected` the same audience (required), saved after it. */
  private async bulkUpdateVisibility(
    userId: number,
    entries: Entry[],
    { visibility, audience }: BulkOperationDto,
  ): Promise<{ success: boolean; affectedCount: number }> {
    const validIds = entries.map((entry) => entry.id);
    if (!visibility) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Visibility value is required');
    }
    await assertMayPublish(this.publishCheck(userId), visibility);
    const anySelected = visibility !== 'selected' && entries.some((entry) => entry.visibility === 'selected');
    const plan = await this.audiences.plan(userId, visibility, audience, anySelected ? 'selected' : undefined);

    if (validIds.length > 0) {
      await this.entryRepository.update({ id: In(validIds), userId }, { visibility });
      await this.audiences.apply(validIds, plan);
      const after = entries.map(({ id, isArchived }) => ({ id, visibility, isArchived }));
      await announcePublished(this.entryRepository, userId, after, entries);
    }
    return { success: true, affectedCount: validIds.length };
  }

  private async bulkAddTags(entries: Entry[], tags?: string[]): Promise<{ success: boolean; affectedCount: number }> {
    if (!tags) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Tags are required');
    }

    const sanitizedTags = tags.map((tag: string) => sanitizeString(tag.trim()).substring(0, 50));

    for (const entry of entries) {
      const mergedTags = [...new Set([...entry.tags, ...sanitizedTags])];
      entry.tags = mergedTags.slice(0, 20);
    }
    if (entries.length > 0) {
      await this.entryRepository.save(entries);
    }

    return { success: true, affectedCount: entries.length };
  }

  private async bulkMove(
    userId: number,
    validIds: number[],
    diaryId?: number,
  ): Promise<{ success: boolean; affectedCount: number }> {
    if (diaryId === undefined || diaryId === null) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Diary ID is required');
    }

    if (!(await this.sharedDiaries.canWriteIn(userId, diaryId))) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND', 'Target diary not found');
    }

    if (validIds.length > 0) {
      await this.entryRepository.update({ id: In(validIds), userId }, { diaryId });
    }
    return { success: true, affectedCount: validIds.length };
  }

  private async bulkUpdateArchived(
    userId: number,
    validIds: number[],
    isArchived?: boolean,
  ): Promise<{ success: boolean; affectedCount: number }> {
    if (typeof isArchived !== 'boolean') {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Archive value is required');
    }

    await this.entryRepository.update({ id: In(validIds), userId }, { isArchived });
    return { success: true, affectedCount: validIds.length };
  }

  /** Re-numbers one or more days' entries 1, 2, 3… in one read and one batch write. */
  private async renumberDays(userId: number, dates: string[]): Promise<void> {
    if (dates.length === 0) return;
    const singleDate = dates.length === 1;
    const remaining = await this.entryRepository.find({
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
      await this.entryRepository.save(changed);
    }
  }

  private publishCheck(userId: number): PublishCheck {
    return { featureFlags: this.featureFlags, runner: this.entryRepository, userId };
  }

  private async getMaxPinnedEntries(userId: number): Promise<number> {
    const config = await this.configService.getConfig(userId);
    return resolveMaxPinnedEntries(config.maxPinnedEntries);
  }
}
