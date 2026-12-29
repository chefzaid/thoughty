import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { isOutOfPublicFeed, isSharingRestricted } from '@/common/entry-audience';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry, Setting, Diary, User } from '@/database/entities';
import {
  keepInlineFileReferences,
  findDuplicates,
  FormatConfig,
  ParsedEntry,
  inlineImagesToAltText,
  writersDayOr,
  entryLocationColumns,
} from '@/common/utils';
import { AttachmentsService } from '@/modules/attachments';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { ConfigService } from '@/modules/config';
import { FeatureFlagsService } from '@/common/feature-flags';
import { FormatConfigDto, PreviewImportDto, ImportDto, PreviewResponseDto, ImportResponseDto } from './dto';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { ImportDiaryLinksService, type ImportedEntryLinks } from './import-diary-links.service';
import { readFormatConfig, saveFormatConfig } from './io-format-settings';
import { exportJournalFile, type ExportFile, type ExportFormat, type TextExportFormat } from './io-export';
import {
  countEntriesByDate,
  findDuplicateEntryIndices,
  loadExistingEntriesForDuplicateCheck,
  MAX_ENTRIES_PER_IMPORT,
  parseImportContent,
  validateImportContent,
} from './io-import';

export type { ExportFile, ExportFormat, TextExportFormat };

@Injectable()
export class IoService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly entryMentions: EntryMentionsService,
    private readonly timeCapsules: TimeCapsuleService,
    private readonly attachmentsService: AttachmentsService,
    private readonly configService: ConfigService,
    private readonly featureFlags: FeatureFlagsService,
    private readonly sharedDiaries: SharedDiaryAccessService,
    private readonly importLinks: ImportDiaryLinksService,
  ) {}

  private getFormatConfig(userId: number): Promise<FormatConfig> {
    return readFormatConfig(this.settingRepository, userId);
  }

  /** The diary an import goes to: one the writer may write in (their own, or one shared with them), else their default. */
  private async getTargetDiaryId(userId: number, providedDiaryId?: number): Promise<number | undefined> {
    if (providedDiaryId) {
      if (!(await this.sharedDiaries.canWriteIn(userId, providedDiaryId))) {
        throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
      }
      return providedDiaryId;
    }

    const defaultDiary = await this.diaryRepository.findOne({
      where: { userId, isDefault: true },
    });

    return defaultDiary?.id;
  }

  private async buildDiaryNameMap(
    userId: number,
    parsedEntries: ParsedEntry[],
    diaryId?: number,
  ): Promise<Map<string, number> | undefined> {
    if (diaryId || !parsedEntries.some((entry) => entry.diaryName)) {
      return undefined;
    }

    const diaries = await this.diaryRepository.find({ where: { userId } });
    return new Map(diaries.map((diary) => [diary.name.toLowerCase(), diary.id]));
  }

  private async getDefaultVisibility(
    userId: number,
    diaryId?: number,
  ): Promise<'public' | 'private'> {
    if (!diaryId) {
      return 'private';
    }

    // A diary shared with the writer is another's: its default is the owner's, and a co-writer's entries start private
    const diary = await this.diaryRepository.findOne({ where: { id: diaryId, userId } });
    return diary?.visibility ?? 'private';
  }

  private resolveEntryDiaryId(
    entry: ParsedEntry,
    targetDiaryId?: number,
    diaryNameMap?: Map<string, number>,
  ): number | undefined {
    if (!diaryNameMap || !entry.diaryName) {
      return targetDiaryId;
    }

    return diaryNameMap.get(entry.diaryName.toLowerCase()) ?? targetDiaryId;
  }

  private async saveImportedEntry(
    userId: number,
    entry: ParsedEntry,
    visibility: 'public' | 'private',
    diaryId: number | undefined,
    nextIndex: number,
    { importedAt, withFiles }: { importedAt: Date; withFiles: boolean },
  ): Promise<number> {
    // A text file carries no attachments, so an inline image it names keeps only its alt text; an archive's pictures
    // point at their files until they are stored
    const markdownContent = withFiles ? keepInlineFileReferences(entry.content) : inlineImagesToAltText(entry.content);
    const saved = await this.entryMentions.save(userId, {
      userId,
      date: entry.date,
      index: nextIndex,
      title: entry.title ?? null,
      timeOfDay: entry.timeOfDay ?? null,
      mood: entry.mood ?? null,
      feelings: entry.feelings ?? [],
      ...entryLocationColumns(entry.location),
      tags: entry.tags,
      content: entry.format === 'markdown' ? markdownContent : entry.content,
      format: entry.format || 'plain',
      visibility,
      isFavorite: entry.isFavorite === true,
      isArchived: entry.isArchived === true,
      diaryId,
      importedAt,
    });
    return saved.id;
  }

  async getFormat(userId: number): Promise<FormatConfig> {
    return this.getFormatConfig(userId);
  }

  async saveFormat(userId: number, dto: FormatConfigDto): Promise<{ success: boolean; config: FormatConfig }> {
    return { success: true, config: await saveFormatConfig(this.settingRepository, userId, dto) };
  }

  /**
   * `today` is the writer's own day, which names the file and dates a reading copy; the UTC day without it. Places
   * stay out of every file unless `includeLocation` asks a JSON file for them. With `wholeDiary` (the export page, not
   * cloud sync), the owner of a shared diary exports it whole (ADR 0026, slice 4): every member's entries the owner
   * may reach, each saying who wrote it, without another member's place; any other export holds the writer's own
   * entries, of a diary shared with them too.
   */
  export(
    userId: number,
    diaryId?: number,
    includeVisibility?: boolean,
    format: ExportFormat = 'txt',
    today = writersDayOr(undefined),
    includeLocation = false,
    wholeDiary = false,
  ): Promise<ExportFile> {
    return exportJournalFile(
      {
        entryRepository: this.entryRepository,
        diaryRepository: this.diaryRepository,
        userRepository: this.userRepository,
        timeCapsules: this.timeCapsules,
        attachmentsService: this.attachmentsService,
        configService: this.configService,
        sharedDiaries: this.sharedDiaries,
        getFormatConfig: (id) => this.getFormatConfig(id),
      },
      { userId, diaryId, includeVisibility, format, today, includeLocation, wholeDiary },
    );
  }

  async preview(userId: number, dto: PreviewImportDto): Promise<PreviewResponseDto> {
    validateImportContent(dto.content);
    const parsedEntries = parseImportContent(dto.content, await this.getFormatConfig(userId), dto.format);
    return this.previewEntries(userId, parsedEntries, dto.diaryId);
  }

  /** The entries a file holds and those of them already in the journal (or in the diary it goes to). */
  async previewEntries(userId: number, parsedEntries: ParsedEntry[], diaryId?: number): Promise<PreviewResponseDto> {
    const existingEntries = await loadExistingEntriesForDuplicateCheck(this.entryRepository, userId, diaryId);
    const duplicates = findDuplicates(parsedEntries, existingEntries);

    return {
      entries: parsedEntries,
      totalCount: parsedEntries.length,
      duplicates: duplicates.map((d) => ({
        date: d.imported.date,
        content:
          d.imported.content.substring(0, 100) + (d.imported.content.length > 100 ? '...' : ''),
      })),
      duplicateCount: duplicates.length,
    };
  }

  async import(userId: number, dto: ImportDto): Promise<ImportResponseDto> {
    validateImportContent(dto.content);
    const parsedEntries = parseImportContent(dto.content, await this.getFormatConfig(userId), dto.format);
    const { entryIds: _entryIds, ...result } = await this.importEntries(userId, parsedEntries, dto);
    return result;
  }

  /**
   * Imports the entries a file holds, without the duplicates unless asked, into the diary chosen or the one each names,
   * and shows each in the other diaries it names (ADR 0027). Returns, besides the counts, each entry's new ID in file
   * order (null for a duplicate left out). `withFiles` keeps the inline images that name a file the import stores next.
   */
  async importEntries(
    userId: number,
    parsedEntries: ParsedEntry[],
    options: { diaryId?: number; skipDuplicates?: boolean; withFiles?: boolean },
  ): Promise<ImportResponseDto & { entryIds: (number | null)[] }> {
    if (parsedEntries.length > MAX_ENTRIES_PER_IMPORT) {
      throw apiError(
        BadRequestException,
        'IMPORT_TOO_MANY_ENTRIES',
        `Too many entries. Maximum ${MAX_ENTRIES_PER_IMPORT} entries per import. Found ${parsedEntries.length}.`,
      );
    }

    const skipDuplicates = options.skipDuplicates !== false;
    const targetDiaryId = await this.getTargetDiaryId(userId, options.diaryId);
    const duplicatesToSkip = skipDuplicates
      ? await findDuplicateEntryIndices(this.entryRepository, userId, parsedEntries, options.diaryId)
      : new Set<number>();
    const entriesToImport = parsedEntries.filter((_, i) => !duplicatesToSkip.has(i));
    // The other diaries the entries name come first, so an entry whose home is a diary just created goes there too
    const otherDiaries = await this.importLinks.resolve(userId, entriesToImport);
    const [diaryNameMap, defaultVisibility, countsByDate] = await Promise.all([
      this.buildDiaryNameMap(userId, parsedEntries, options.diaryId),
      this.getDefaultVisibility(userId, targetDiaryId),
      countEntriesByDate(
        this.entryRepository,
        userId,
        entriesToImport.map((entry) => entry.date),
      ),
    ]);
    // While public sharing is off, or moderation keeps the writer from sharing, or the writer is out of the public
    // feed (ADR 0028), every imported entry comes in private
    const mayPublish =
      (await this.featureFlags.isEnabled('publicSharing')) &&
      !(await isSharingRestricted(this.entryRepository, userId)) &&
      !(await isOutOfPublicFeed(this.entryRepository, userId));
    const intoOwnDiary = !options.diaryId || (await this.diaryRepository.exists({ where: { id: options.diaryId, userId } }));

    const entryIds: (number | null)[] = [];
    const linked: ImportedEntryLinks[] = [];
    // Every entry of one import shares its moment, which also tells When you write to read only typed times
    const saving = { importedAt: new Date(), withFiles: options.withFiles === true };

    for (const [i, entry] of parsedEntries.entries()) {
      if (duplicatesToSkip.has(i)) {
        entryIds.push(null);
        continue;
      }

      const nextIndex = (countsByDate.get(entry.date) ?? 0) + 1;
      countsByDate.set(entry.date, nextIndex);
      const entryDiaryId = this.resolveEntryDiaryId(entry, targetDiaryId, diaryNameMap);
      // Every entry imported into a diary shared with the writer comes in private, as their new entries there do
      const visibility = mayPublish && intoOwnDiary ? entry.visibility || defaultVisibility : 'private';
      const entryId = await this.saveImportedEntry(userId, entry, visibility, entryDiaryId, nextIndex, saving);
      if (entry.alsoIn) {
        linked.push({ entryId, homeDiaryId: entryDiaryId ?? null, alsoIn: entry.alsoIn });
      }
      entryIds.push(entryId);
    }

    const importedCount = entryIds.filter((id) => id !== null).length;
    return {
      success: true,
      importedCount,
      skippedCount: parsedEntries.length - importedCount,
      totalProcessed: parsedEntries.length,
      ...(await this.importLinks.link(userId, linked, otherDiaries)),
      entryIds,
    };
  }
}
