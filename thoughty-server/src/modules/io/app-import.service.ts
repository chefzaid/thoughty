import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Attachment, Diary, Entry } from '@/database/entities';
import { entryLocationColumns, normalizeEntryTitle, normalizeMood, normalizeTimeOfDay, replaceInlineImages, sanitizeString } from '@/common/utils';
import { AttachmentsService } from '@/modules/attachments';
import { ConfigService } from '@/modules/config';
import { DiariesService } from '@/modules/diaries';
import { resolveMaxPinnedEntries } from '@/modules/entries/entries-command.service';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { EntryInlineImagesService } from '@/modules/entries/entry-inline-images.service';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import {
  AppImportDto,
  AppImportEntryDto,
  AppImportResponseDto,
  AppImportedEntryDto,
  ImportAttachmentsResponseDto,
} from './dto';

function journalKey(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * An imported entry's inline photos name the files the browser sends next (`attachment:<file name>`)
 * and become references to them as they are stored; a reference to an attachment ID keeps its alt text.
 */
function keepImportedFileReferences(content: string): string {
  return replaceInlineImages(content, (reference) => (reference.fileName === null ? reference.alt : reference.raw));
}

function cleanTags(tags: string[]): string[] {
  return [...new Set(tags.map((tag) => sanitizeString(tag.trim()).substring(0, 50)).filter(Boolean))];
}

/**
 * Brings in entries parsed in the browser from another journaling app's export,
 * then the photos and recordings that go with them. Each entry keeps its source
 * ID, so an interrupted import can simply be run again.
 */
@Injectable()
export class AppImportService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    @InjectRepository(Attachment)
    private readonly attachmentRepository: Repository<Attachment>,
    private readonly diariesService: DiariesService,
    private readonly attachmentsService: AttachmentsService,
    private readonly entryMentions: EntryMentionsService,
    private readonly inlineImages: EntryInlineImagesService,
    private readonly configService: ConfigService,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  async importEntries(userId: number, dto: AppImportDto): Promise<AppImportResponseDto> {
    const fallbackDiaryId = await this.resolveDiaryId(userId, dto.diaryId);
    const journals = dto.journalsAsDiaries
      ? await this.resolveJournalDiaries(userId, dto.entries)
      : { ids: new Map<string, number>(), created: [] };

    const refOf = (entry: AppImportEntryDto) => `${dto.source}:${entry.sourceId}`;
    const existing = await this.entryRepository.find({
      select: { id: true, importRef: true },
      where: { userId, importRef: In(dto.entries.map(refOf)) },
    });
    const entryIdByRef = new Map(existing.map((entry) => [entry.importRef as string, entry.id]));
    const attachedFiles = await this.attachedFileNames(userId, existing.map((entry) => entry.id));

    const pending = new Map<string, AppImportEntryDto>();
    for (const entry of dto.entries) {
      if (!entryIdByRef.has(refOf(entry))) {
        pending.set(refOf(entry), entry);
      }
    }

    const nextIndex = await this.countEntriesByDate(userId, [...pending.values()].map((entry) => entry.date));
    const pinSlots = await this.freePinSlots(userId, [...pending.values()].filter((entry) => entry.pinned === true).length);
    // Marks the batch as imported, so When you write reads only the times the source app gave
    const importedAt = new Date();
    const rows = [...pending.entries()].map(([importRef, entry]) => {
      const index = (nextIndex.get(entry.date) ?? 0) + 1;
      nextIndex.set(entry.date, index);
      return this.entryRepository.create({
        userId,
        diaryId: (entry.journal && journals.ids.get(journalKey(entry.journal))) || fallbackDiaryId || null,
        date: entry.date,
        index,
        title: normalizeEntryTitle(entry.title),
        timeOfDay: normalizeTimeOfDay(entry.timeOfDay),
        mood: normalizeMood(entry.mood),
        ...entryLocationColumns(entry.location),
        tags: cleanTags(entry.tags),
        content: keepImportedFileReferences(entry.content),
        format: 'markdown',
        visibility: 'private',
        isFavorite: entry.favorite === true,
        isArchived: entry.archived === true,
        isPinned: entry.pinned === true && pinSlots.take(),
        importRef,
        importedAt,
      });
    });

    if (rows.length > 0) {
      try {
        const saved = await this.entryMentions.save(userId, rows);
        for (const entry of saved) {
          entryIdByRef.set(entry.importRef as string, entry.id);
        }
      } catch (error) {
        if ((error as { code?: string }).code === '23505') {
          throw apiError(ConflictException, 'APP_IMPORT_IN_PROGRESS');
        }
        throw error;
      }
    }

    const entries: AppImportedEntryDto[] = dto.entries.map((entry) => {
      const entryId = entryIdByRef.get(refOf(entry)) as number;
      return {
        sourceId: entry.sourceId,
        entryId,
        alreadyImported: !pending.has(refOf(entry)),
        attachedFiles: attachedFiles.get(entryId) ?? [],
      };
    });

    return {
      entries,
      importedCount: rows.length,
      alreadyImportedCount: dto.entries.length - rows.length,
      createdDiaries: journals.created,
    };
  }

  /**
   * How many of the entries to pin the writer's pinned-entry limit leaves room for, taken in import
   * order: the pinned notes past it are imported unpinned, as a restore from the recycle bin does.
   */
  private async freePinSlots(userId: number, wanted: number): Promise<{ take: () => boolean }> {
    let free = 0;
    if (wanted > 0) {
      const limit = resolveMaxPinnedEntries((await this.configService.getConfig(userId)).maxPinnedEntries);
      free = limit - (await this.entryRepository.count({ where: { userId, isPinned: true } }));
    }
    return {
      take: () => {
        free -= 1;
        return free >= 0;
      },
    };
  }

  /** Stores each file on the entry named at the same position in `entryIds`. */
  async attachFiles(
    userId: number,
    files: Express.Multer.File[] | undefined,
    entryIdsField: string,
  ): Promise<ImportAttachmentsResponseDto> {
    const entryIds = entryIdsField.split(',').map(Number);
    if (!files?.length || files.length !== entryIds.length) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Send one entry ID for each file');
    }

    const uniqueIds = [...new Set(entryIds)];
    const owned = await this.entryRepository.count({ where: { userId, id: In(uniqueIds) } });
    if (owned !== uniqueIds.length) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    for (const file of files) {
      await this.attachmentsService.assertUploadable(file);
    }

    const attachments: ImportAttachmentsResponseDto['attachments'] = [];
    for (const [position, file] of files.entries()) {
      const attachment = await this.attachmentsService.upload(userId, file, entryIds[position]);
      attachments.push({
        id: attachment.id,
        entryId: entryIds[position],
        originalFilename: attachment.originalFilename,
      });
    }
    await this.inlineImages.resolveImportedFiles(userId, attachments);
    return { attachments };
  }

  /** The diary picked for the import: one the writer may write in (their own, or one shared with them), else their default. */
  private async resolveDiaryId(userId: number, diaryId?: number): Promise<number | undefined> {
    if (diaryId) {
      if (!(await this.sharedDiaries.canWriteIn(userId, diaryId))) {
        throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
      }
      return diaryId;
    }
    const diary = await this.diaryRepository.findOne({ where: { userId, isDefault: true } });
    return diary?.id;
  }

  /** Matches journals to diaries by name, ignoring case, and creates private diaries for the rest. */
  private async resolveJournalDiaries(
    userId: number,
    entries: AppImportEntryDto[],
  ): Promise<{ ids: Map<string, number>; created: string[] }> {
    const journalNames = new Map<string, string>();
    for (const entry of entries) {
      const name = entry.journal?.trim();
      if (name && !journalNames.has(journalKey(name))) {
        journalNames.set(journalKey(name), name);
      }
    }

    const ids = new Map<string, number>();
    const created: string[] = [];
    if (journalNames.size === 0) {
      return { ids, created };
    }

    const loadDiaries = async () => {
      for (const diary of await this.diaryRepository.find({ where: { userId } })) {
        ids.set(journalKey(diary.name), diary.id);
      }
    };
    await loadDiaries();

    for (const [key, name] of journalNames) {
      if (ids.has(key)) {
        continue;
      }
      try {
        const diary = await this.diariesService.create(userId, { name, visibility: 'private' });
        ids.set(key, diary.id);
        created.push(diary.name);
      } catch (error) {
        if (!(error instanceof ConflictException)) {
          throw error;
        }
        // A parallel request created it first
        await loadDiaries();
      }
    }
    return { ids, created };
  }

  private async attachedFileNames(userId: number, entryIds: number[]): Promise<Map<number, string[]>> {
    const names = new Map<number, string[]>();
    if (entryIds.length === 0) {
      return names;
    }

    const attachments = await this.attachmentRepository.find({
      select: { entryId: true, originalFilename: true },
      where: { userId, entryId: In(entryIds) },
    });
    for (const attachment of attachments) {
      const entryId = attachment.entryId as number;
      names.set(entryId, [...(names.get(entryId) ?? []), attachment.originalFilename]);
    }
    return names;
  }

  /** Entries already on each day, so imported ones are numbered after them. */
  private async countEntriesByDate(userId: number, dates: string[]): Promise<Map<string, number>> {
    const uniqueDates = [...new Set(dates)];
    if (uniqueDates.length === 0) {
      return new Map();
    }

    const rows: Array<{ date: string; count: string }> = await this.entryRepository
      .createQueryBuilder('e')
      .select(`to_char(e.date, 'YYYY-MM-DD')`, 'date')
      .addSelect('COUNT(*)', 'count')
      .where('e.user_id = :userId', { userId })
      .andWhere('e.date IN (:...dates)', { dates: uniqueDates })
      .groupBy('e.date')
      .getRawMany();
    return new Map(rows.map((row) => [row.date, Number(row.count)]));
  }
}
