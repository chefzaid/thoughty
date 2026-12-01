import { Injectable } from '@nestjs/common';
import { EntryRevision } from '@/database/entities';
import {
  CreateEntryDto,
  UpdateEntryDto,
  UpdateEntryTaskDto,
  UpdateVisibilityDto,
  GetEntriesQueryDto,
  GetFirstEntryQueryDto,
  GetEntryByDateQueryDto,
  GetHighlightsQueryDto,
  GetEntryCalendarQueryDto,
  EntryCalendarResponseDto,
  GetRandomEntryQueryDto,
  RandomEntryResponseDto,
  GetComfortReadsQueryDto,
  ComfortReadsResponseDto,
  GetEntryReaderQueryDto,
  EntryReaderResponseDto,
  GetOpenTasksQueryDto,
  OpenTasksResponseDto,
  BulkOperationDto,
  EntriesListResponseDto,
  EntryBacklinksResponseDto,
  EntryHighlightsResponseDto,
  EntryLookupResponseDto,
  EntryMutationResponseDto,
  TagUsageListResponseDto,
} from './dto';
import { toEntryResponse } from './entry-response.mapper';
import { EntriesQueryService } from './entries-query.service';
import { EntryLookupService } from './entry-lookup.service';
import { EntriesCommandService } from './entries-command.service';
import { EntryListCacheService } from './entry-list-cache.service';
import { EntryListService } from './entry-list.service';
import { EntryTaskListService } from './entry-task-list.service';
import { EntryOpenTasksService } from './entry-open-tasks.service';
import { EntryCalendarService } from './entry-calendar.service';
import { EntryRandomService } from './entry-random.service';
import { EntryComfortReadsService } from './entry-comfort-reads.service';
import { EntryReaderService } from './entry-reader.service';
import { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { withEntryAuthor } from './entry-author';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';

@Injectable()
export class EntriesService {
  constructor(
    private readonly entriesQueryService: EntriesQueryService,
    private readonly entryLookupService: EntryLookupService,
    private readonly entriesCommandService: EntriesCommandService,
    private readonly entryListCacheService: EntryListCacheService,
    private readonly entryListService: EntryListService,
    private readonly entryTaskListService: EntryTaskListService,
    private readonly entryOpenTasksService: EntryOpenTasksService,
    private readonly entryCalendarService: EntryCalendarService,
    private readonly entryRandomService: EntryRandomService,
    private readonly entryComfortReadsService: EntryComfortReadsService,
    private readonly entryReaderService: EntryReaderService,
    private readonly timeCapsuleService: TimeCapsuleService,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  /**
   * A page of the journal list, from the cache while the writer's entries are unchanged. A list that holds other
   * members' entries (a shared diary's, or All diaries while one is shared with the writer) changes with their
   * writing, which the writer's version does not follow, so it is read each time.
   */
  async getEntries(userId: number, query: GetEntriesQueryDto): Promise<EntriesListResponseDto> {
    const scope = await this.sharedDiaries.readScope(userId, query.diaryId);
    if (scope.sharedDiaryIds.length > 0) {
      return this.entryListService.getEntries(userId, query, scope);
    }
    return this.entryListCacheService.getOrLoad(userId, query, () =>
      this.entryListService.getEntries(userId, query, scope),
    );
  }

  async getDates(userId: number): Promise<{ dates: string[] }> {
    return this.entriesQueryService.getDates(userId);
  }

  async getCalendarMonth(userId: number, query: GetEntryCalendarQueryDto): Promise<EntryCalendarResponseDto> {
    return this.entryCalendarService.getMonth(userId, query);
  }

  async getRandomEntry(userId: number, query: GetRandomEntryQueryDto): Promise<RandomEntryResponseDto> {
    return this.entryRandomService.pick(userId, query);
  }

  async getComfortReads(userId: number, query: GetComfortReadsQueryDto): Promise<ComfortReadsResponseDto> {
    return this.entryComfortReadsService.pick(userId, query);
  }

  async readEntry(userId: number, query: GetEntryReaderQueryDto): Promise<EntryReaderResponseDto> {
    return this.entryReaderService.read(userId, query);
  }

  async getFirstEntry(
    userId: number,
    query: GetFirstEntryQueryDto,
  ): Promise<{
    found: boolean;
    entryId?: number;
    years: number[];
    months: string[];
  }> {
    return this.entryLookupService.getFirstEntry(userId, query);
  }

  async getEntryByDate(
    userId: number,
    query: GetEntryByDateQueryDto,
  ): Promise<EntryLookupResponseDto> {
    const { entry, shared = false, ...result } = await this.entryLookupService.getEntryByDate(userId, query);
    // An entry of a diary shared with the writer says who wrote it, which tells the journal to open it in that diary
    return entry ? { ...result, entry: withEntryAuthor(toEntryResponse(entry), entry, userId, shared) } : result;
  }

  async getBacklinks(userId: number, entryId: number): Promise<EntryBacklinksResponseDto> {
    return this.entryLookupService.getBacklinks(userId, entryId);
  }

  async create(userId: number, dto: CreateEntryDto): Promise<{ success: boolean; entryId: number }> {
    return this.entriesCommandService.create(userId, dto);
  }

  async update(
    userId: number,
    id: number,
    dto: UpdateEntryDto,
  ): Promise<EntryMutationResponseDto> {
    const result = await this.entriesCommandService.update(userId, id, dto);
    return { success: result.success, entry: toEntryResponse(result.entry) };
  }

  async getOpenTasks(userId: number, query: GetOpenTasksQueryDto): Promise<OpenTasksResponseDto> {
    return this.entryOpenTasksService.list(userId, query);
  }

  async setTask(
    userId: number,
    id: number,
    dto: UpdateEntryTaskDto,
  ): Promise<EntryMutationResponseDto> {
    const result = await this.entryTaskListService.setTask(userId, id, dto);
    return { success: result.success, entry: toEntryResponse(result.entry) };
  }

  async updateVisibility(
    userId: number,
    id: number,
    visibility: UpdateVisibilityDto['visibility'],
    audience?: UpdateVisibilityDto['audience'],
  ): Promise<EntryMutationResponseDto> {
    const result = await this.entriesCommandService.updateVisibility(userId, id, visibility, audience);
    return { success: result.success, entry: toEntryResponse(result.entry) };
  }

  async toggleFavorite(
    userId: number,
    id: number,
    isFavorite: boolean,
  ): Promise<EntryMutationResponseDto> {
    const result = await this.entriesCommandService.toggleFavorite(userId, id, isFavorite);
    return { success: result.success, entry: toEntryResponse(result.entry) };
  }

  async toggleArchived(
    userId: number,
    id: number,
    isArchived: boolean,
  ): Promise<EntryMutationResponseDto> {
    const result = await this.entriesCommandService.toggleArchived(userId, id, isArchived);
    return { success: result.success, entry: toEntryResponse(result.entry) };
  }

  async togglePinned(
    userId: number,
    id: number,
    isPinned: boolean,
  ): Promise<EntryMutationResponseDto> {
    const result = await this.entriesCommandService.togglePinned(userId, id, isPinned);
    return { success: result.success, entry: toEntryResponse(result.entry) };
  }

  /** Opens a sealed time capsule before its date, at the writer's request; nothing is emailed. */
  async unseal(userId: number, id: number): Promise<EntryMutationResponseDto> {
    const entry = await this.timeCapsuleService.openEarly(userId, id);
    return { success: true, entry: toEntryResponse(entry) };
  }

  async getHighlights(userId: number, query: GetHighlightsQueryDto): Promise<EntryHighlightsResponseDto> {
    return this.entriesQueryService.getHighlights(userId, query);
  }

  async deleteAll(userId: number, diaryId?: number): Promise<{ success: boolean; deletedCount: number }> {
    return this.entriesCommandService.deleteAll(userId, diaryId);
  }

  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    return this.entriesCommandService.delete(userId, id);
  }

  async bulkOperation(
    userId: number,
    dto: BulkOperationDto,
  ): Promise<{ success: boolean; affectedCount: number }> {
    return this.entriesCommandService.bulkOperation(userId, dto);
  }

  async renameTag(
    userId: number,
    oldTag: string,
    newTag: string,
  ): Promise<{ success: boolean; affectedCount: number }> {
    return this.entriesCommandService.renameTag(userId, oldTag, newTag);
  }

  async getTagUsage(userId: number): Promise<TagUsageListResponseDto> {
    return this.entriesQueryService.getTagUsage(userId);
  }

  async deleteTag(userId: number, tag: string): Promise<{ success: boolean; affectedCount: number }> {
    return this.entriesCommandService.deleteTag(userId, tag);
  }

  async reorderEntries(
    userId: number,
    date: string,
    orderedIds: number[],
  ): Promise<{ success: boolean }> {
    return this.entriesCommandService.reorderEntries(userId, date, orderedIds);
  }

  async getRevisions(userId: number, entryId: number): Promise<EntryRevision[]> {
    return this.entriesQueryService.getRevisions(userId, entryId);
  }

  async deleteRevision(userId: number, entryId: number, revisionId: number): Promise<{ success: boolean }> {
    return this.entriesCommandService.deleteRevision(userId, entryId, revisionId);
  }
}
