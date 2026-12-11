import { entryInDiarySql } from '@/common/entry-diaries';
import { Injectable, BadRequestException, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { isOutOfPublicFeed, isSharingRestricted } from '@/common/entry-audience';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry, Setting, Diary, User } from '@/database/entities';
import {
  generateTextFile,
  generateJsonFile,
  generateMarkdownFile,
  generateCsvFile,
  parseTextFile,
  parseJsonFile,
  parseMarkdownFile,
  parseCsvFile,
  isThoughtyCsv,
  ForeignCsvError,
  CsvSyntaxError,
  keepInlineFileReferences,
  findDuplicates,
  FormatConfig,
  ParsedEntry,
  EMBEDDED_BOOK_IMAGE_TYPES,
  embeddedBookImageCondition,
  inlineImagesToAltText,
  writersDayOr,
  bookCopy,
  resolveBookLanguage,
  type BookLanguage,
  entryLocationColumns,
} from '@/common/utils';
import { AttachmentsService } from '@/modules/attachments';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { ConfigService } from '@/modules/config';
import { FeatureFlagsService } from '@/common/feature-flags';
import { FormatConfigDto, PreviewImportDto, ImportDto, PreviewResponseDto, ImportResponseDto } from './dto';
import { readableEntrySql } from '@/common/content-lock';
import { entryWriterName, memberDiaryIdsSql, withoutOthersPlace } from '@/common/shared-diaries';
import { joinEntryAuthors } from '@/modules/entries/entry-author';
import { entryReadScope, SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { renderJournalDocument } from './io-export-document';
import { withExportDiaries } from './io-export-diaries';
import { ImportDiaryLinksService, type ImportedEntryLinks } from './import-diary-links.service';
import { readFormatConfig, saveFormatConfig } from './io-format-settings';

const MAX_IMPORT_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_ENTRIES_PER_IMPORT = 10000;

export type TextExportFormat = 'txt' | 'json' | 'md';
export type ExportFormat = TextExportFormat | 'csv' | 'pdf' | 'html' | 'epub';

function isDocumentFormat(format: ExportFormat): format is 'pdf' | 'html' | 'epub' {
  return format === 'pdf' || format === 'html' || format === 'epub';
}

/** Another member's entry as an export of a whole shared diary holds it: with its writer, without its place. */
function withWriter(entry: Entry, readerId: number, language: BookLanguage): Entry & { author: string; writer: string } {
  const writer = entryWriterName(entry) ?? bookCopy(language).formerMember;
  return { ...withoutOthersPlace(entry, readerId), author: writer, writer };
}

export interface ExportFile {
  content: string | Buffer;
  filename: string;
  contentType: string;
}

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

  private validateImportContent(content: string): void {
    if (!content) {
      throw apiError(BadRequestException, 'IMPORT_CONTENT_REQUIRED');
    }
    if (typeof content !== 'string') {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Content must be a string');
    }
    if (content.length > MAX_IMPORT_SIZE) {
      throw apiError(
        PayloadTooLargeException,
        'IMPORT_FILE_TOO_LARGE',
        `File too large. Maximum size is ${MAX_IMPORT_SIZE / 1024 / 1024}MB`,
      );
    }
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

  private async buildDuplicatesToSkip(
    userId: number,
    parsedEntries: ParsedEntry[],
    skipDuplicates: boolean,
    diaryId?: number,
  ): Promise<Set<number>> {
    const duplicatesToSkip = new Set<number>();
    if (!skipDuplicates) {
      return duplicatesToSkip;
    }

    const qb = this.entryRepository
      .createQueryBuilder('e')
      .where('e.user_id = :userId', { userId })
      .andWhere(readableEntrySql(userId));

    if (diaryId) {
      qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
    }

    const existingEntries = await qb.getMany();
    const duplicates = findDuplicates(parsedEntries, existingEntries);

    for (const duplicate of duplicates) {
      const index = parsedEntries.indexOf(duplicate.imported);
      if (index !== -1) {
        duplicatesToSkip.add(index);
      }
    }

    return duplicatesToSkip;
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
    { importedAt, withFiles }: { importedAt: Date; withFiles: boolean },
  ): Promise<number> {
    const countResult = await this.entryRepository.count({
      where: { userId, date: entry.date },
    });
    const nextIndex = countResult + 1;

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
  async export(
    userId: number,
    diaryId?: number,
    includeVisibility?: boolean,
    format: ExportFormat = 'txt',
    today = writersDayOr(undefined),
    includeLocation = false,
    wholeDiary = false,
  ): Promise<ExportFile> {
    const [diary, scope, config] = await Promise.all([
      diaryId ? this.sharedDiaries.readableDiary(userId, diaryId) : null,
      wholeDiary ? this.sharedDiaries.wholeDiaryScope(userId, diaryId) : entryReadScope(userId, []),
      this.configService.getConfig(userId),
    ]);
    const language = resolveBookLanguage(config.language);

    // Locked entries stay out unless the request is unlocked; the data download keeps them (with the PIN)
    const qb = this.entryRepository
      .createQueryBuilder('e')
      .where(scope.where, scope.parameters)
      .andWhere(readableEntrySql(userId))
      .orderBy('e.date', 'ASC')
      .addOrderBy('e.index', 'ASC');

    if (diaryId) {
      qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
    }
    qb.leftJoinAndSelect('e.extraDiaries', 'xd');
    if (isDocumentFormat(format)) {
      qb.leftJoinAndSelect('e.attachments', 'documentImage', embeddedBookImageCondition('documentImage'), {
        imageTypes: EMBEDDED_BOOK_IMAGE_TYPES,
      });
    }
    const named = scope.sharedDiaryIds.length > 0;
    if (named) {
      joinEntryAuthors(qb);
    }

    // Data files keep sealed time capsules as written, marked sealed, so the export is complete; the PDF,
    // HTML and EPUB reading copies leave them out like books do
    const loaded = await qb.getMany();
    const read = isDocumentFormat(format)
      ? loaded.filter((entry) => !entry.sealedUntil)
      : await this.timeCapsules.reveal(loaded);
    const entries = named ? read.map((entry) => withWriter(entry, userId, language)) : read;

    // Every diary each entry is in: its home when exporting all diaries, and the others it is shown in (ADR 0027)
    const diaries: { id: number; name: string }[] = await this.diaryRepository.query(
      `SELECT id, name FROM diaries WHERE user_id = $1 OR id IN (${memberDiaryIdsSql('$1')})`,
      [userId],
    );
    const entriesWithDiary = withExportDiaries(entries, userId, diaryId, new Map(diaries.map((d) => [Number(d.id), d.name])));

    let fileContent: string | Buffer;
    let extension: string;
    let contentType: string;

    switch (format) {
      case 'json':
        fileContent = generateJsonFile(entriesWithDiary, includeVisibility, includeLocation);
        extension = 'json';
        contentType = 'application/json; charset=utf-8';
        break;
      case 'md':
        fileContent = generateMarkdownFile(entriesWithDiary, includeVisibility);
        extension = 'md';
        contentType = 'text/markdown; charset=utf-8';
        break;
      case 'csv':
        fileContent = generateCsvFile(entriesWithDiary, includeVisibility);
        extension = 'csv';
        contentType = 'text/csv; charset=utf-8';
        break;
      case 'pdf':
      case 'html':
      case 'epub': {
        // The document's own words follow the writer's app language, as books and the opt-in emails do
        const user = await this.userRepository.findOne({ where: { id: userId } });
        const document = await renderJournalDocument({
          entries,
          format,
          diaryName: diary?.name ?? null,
          author: user?.username,
          today,
          language,
          readFile: (storedFilename, maxBytes) => this.attachmentsService.getFileBuffer(storedFilename, maxBytes),
        });
        fileContent = document.content;
        extension = document.extension;
        contentType = document.contentType;
        break;
      }
      default: {
        const formatConfig = await this.getFormatConfig(userId);
        fileContent = generateTextFile(entriesWithDiary, formatConfig, includeVisibility);
        extension = 'txt';
        contentType = 'text/plain; charset=utf-8';
        break;
      }
    }

    let diaryLabel = 'all_diaries';
    if (diaryId) {
      diaryLabel = diary ? diary.name.replaceAll(/[^a-zA-Z0-9_-]/g, '_') : `diary${diaryId}`;
    }
    const filename = `thoughty_${diaryLabel}_${today}.${extension}`;

    return { content: fileContent, filename, contentType };
  }

  /**
   * The entries of a file: a Thoughty CSV export (by its header, and required when `format` says the file is CSV),
   * JSON, Markdown (`# YYYY-MM-DD` headings), or the writer's text format.
   */
  private parseContent(content: string, formatConfig: FormatConfig, format?: 'csv'): ParsedEntry[] {
    if (format === 'csv' || isThoughtyCsv(content)) {
      try {
        return parseCsvFile(content);
      } catch (error) {
        if (error instanceof ForeignCsvError) {
          throw apiError(BadRequestException, 'IMPORT_CSV_NOT_THOUGHTY');
        }
        if (error instanceof CsvSyntaxError) {
          throw apiError(BadRequestException, 'IMPORT_CSV_INVALID');
        }
        throw error;
      }
    }
    const trimmed = content.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return parseJsonFile(content);
      } catch {
        // Not valid JSON, fall through
      }
    }
    if (/^#\s+\d{4}-\d{2}-\d{2}/m.test(trimmed)) {
      return parseMarkdownFile(content);
    }
    return parseTextFile(content, formatConfig);
  }

  async preview(userId: number, dto: PreviewImportDto): Promise<PreviewResponseDto> {
    this.validateImportContent(dto.content);
    const parsedEntries = this.parseContent(dto.content, await this.getFormatConfig(userId), dto.format);
    return this.previewEntries(userId, parsedEntries, dto.diaryId);
  }

  /** The entries a file holds and those of them already in the journal (or in the diary it goes to). */
  async previewEntries(userId: number, parsedEntries: ParsedEntry[], diaryId?: number): Promise<PreviewResponseDto> {
    // Get existing entries; a locked one is not compared unless the request is unlocked
    const qb = this.entryRepository
      .createQueryBuilder('e')
      .where('e.user_id = :userId', { userId })
      .andWhere(readableEntrySql(userId));

    if (diaryId) {
      qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
    }

    const existingEntries = await qb.getMany();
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
    this.validateImportContent(dto.content);
    const parsedEntries = this.parseContent(dto.content, await this.getFormatConfig(userId), dto.format);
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
    const duplicatesToSkip = await this.buildDuplicatesToSkip(userId, parsedEntries, skipDuplicates, options.diaryId);
    // The other diaries the entries name come first, so an entry whose home is a diary just created goes there too
    const otherDiaries = await this.importLinks.resolve(userId, parsedEntries.filter((_, i) => !duplicatesToSkip.has(i)));
    const [diaryNameMap, defaultVisibility] = await Promise.all([
      this.buildDiaryNameMap(userId, parsedEntries, options.diaryId),
      this.getDefaultVisibility(userId, targetDiaryId),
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

      const entryDiaryId = this.resolveEntryDiaryId(entry, targetDiaryId, diaryNameMap);
      // Every entry imported into a diary shared with the writer comes in private, as their new entries there do
      const visibility = mayPublish && intoOwnDiary ? entry.visibility || defaultVisibility : 'private';
      const entryId = await this.saveImportedEntry(userId, entry, visibility, entryDiaryId, saving);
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
