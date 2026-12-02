import { entryInDiarySql } from '@/common/entry-diaries';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Diary, Entry } from '@/database/entities';
import {
  bookCopy,
  resolveBookLanguage,
  ArchivePathAllocator,
  archiveUnfiledFolderName,
  renderArchiveEntry,
  renderArchiveReadme,
  safeArchiveName,
  splitExtension,
  ZipWriter,
  type ArchiveLanguage,
  type ArchiveLink,
  type ArchiveOmittedFile,
  type ZipSink,
} from '@/common/utils';
import { AttachmentsService, isVideoMimetype, storedSizeCeilingFor } from '@/modules/attachments';
import { ConfigService } from '@/modules/config';
import { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { readableEntrySql } from '@/common/content-lock';
import { entryWriterName, memberDiaryIdsSql } from '@/common/shared-diaries';
import { joinEntryAuthors } from '@/modules/entries/entry-author';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { withExportDiaries, type EntryWithExportDiaries } from './io-export-diaries';

/** Videos go into an archive until they reach 2 GB in all; the README lists the ones left out. */
export const MAX_ARCHIVE_VIDEO_BYTES = 2 * 1024 * 1024 * 1024;

export interface MarkdownArchive {
  filename: string;
  /** Streams the archive into `sink`, one entry and one attachment at a time. */
  write(sink: ZipSink): Promise<void>;
}

function entryDate(date: string | Date): string {
  return typeof date === 'string' ? date.slice(0, 10) : date.toISOString().slice(0, 10);
}

/** The videos past the archive's video budget, by the sizes recorded at upload, oldest entries first. */
function videosOverBudget(entries: Entry[]): { ids: Set<number>; listed: ArchiveOmittedFile[] } {
  const ids = new Set<number>();
  const listed: ArchiveOmittedFile[] = [];
  let videoBytes = 0;
  for (const entry of entries) {
    for (const attachment of entry.attachments ?? []) {
      if (!isVideoMimetype(attachment.mimetype)) {
        continue;
      }
      if (videoBytes + attachment.size > MAX_ARCHIVE_VIDEO_BYTES) {
        ids.add(attachment.id);
        listed.push({ date: entryDate(entry.date), name: attachment.originalFilename });
      } else {
        videoBytes += attachment.size;
      }
    }
  }
  return { ids, listed };
}

/** Full export as a folder of Markdown files, one per entry, with the attachments beside them. */
@Injectable()
export class MarkdownArchiveService {
  private readonly logger = new Logger(MarkdownArchiveService.name);

  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    private readonly attachmentsService: AttachmentsService,
    private readonly configService: ConfigService,
    private readonly timeCapsules: TimeCapsuleService,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  /**
   * Checks the diary and loads the entries before anything is sent, so errors still get a status code.
   * `exportedOn` is the writer's own day, which names the archive and dates its README.
   */
  async prepare(userId: number, diaryId: number | undefined, exportedOn: string): Promise<MarkdownArchive> {
    // The writer's diaries, and those shared with them, which hold their own entries too (ADR 0026)
    const diaries: Pick<Diary, 'id' | 'name'>[] = (
      (await this.diaryRepository.query(
        `SELECT id, name FROM diaries WHERE user_id = $1 OR id IN (${memberDiaryIdsSql('$1')}) ORDER BY user_id <> $1, position, id`,
        [userId],
      )) as { id: number; name: string }[]
    ).map((row) => ({ id: Number(row.id), name: row.name }));
    const diary = diaryId ? diaries.find((candidate) => candidate.id === diaryId) : undefined;
    if (diaryId && !diary) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }

    // The owner of a shared diary archives it whole, every member's entries saying who wrote them (ADR 0026, slice 4)
    const scope = await this.sharedDiaries.wholeDiaryScope(userId, diaryId);
    const query = this.entryRepository
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.attachments', 'a')
      .leftJoinAndSelect('e.extraDiaries', 'xd')
      .where(scope.where, scope.parameters)
      .andWhere(readableEntrySql(userId))
      .orderBy('e.date', 'ASC')
      .addOrderBy('e.index', 'ASC')
      .addOrderBy('a.created_at', 'ASC');
    if (diaryId) {
      query.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
    }
    const named = scope.sharedDiaryIds.length > 0;
    if (named) {
      joinEntryAuthors(query);
    }
    // Sealed time capsules are written as they were sealed, marked `sealed_until`, so the archive is complete
    const [entries, config] = await Promise.all([
      query.getMany().then((loaded) => this.timeCapsules.reveal(loaded)),
      this.configService.getConfig(userId),
    ]);
    const language: ArchiveLanguage = resolveBookLanguage(config.language);
    const label = diary ? diary.name.replaceAll(/[^a-zA-Z0-9_-]/g, '_') : 'all_diaries';
    const writers = named
      ? new Map(entries.map((entry) => [entry.id, entryWriterName(entry) ?? bookCopy(language).formerMember]))
      : null;

    return {
      filename: `thoughty_${label}_${exportedOn}.zip`,
      write: (sink) => this.write(sink, withExportDiaries(entries, userId, undefined, new Map(diaries.map((d) => [d.id, d.name]))), diaries, language, exportedOn, writers),
    };
  }

  private async write(
    sink: ZipSink,
    entries: EntryWithExportDiaries<Entry>[],
    diaries: Pick<Diary, 'id' | 'name'>[],
    language: ArchiveLanguage,
    exportedOn: string,
    writers: Map<number, string> | null,
  ): Promise<void> {
    const zip = new ZipWriter(sink);
    const paths = new ArchivePathAllocator();
    const diaryNames = new Map(diaries.map((diary) => [diary.id, diary.name]));
    const folders = new Map<number | null, string>();
    const folderFor = (diaryId: number | null): string => {
      let folder = folders.get(diaryId);
      if (!folder) {
        const name = diaryId === null ? undefined : diaryNames.get(diaryId);
        folder = paths.allocate(name ? safeArchiveName(name, `diary-${diaryId}`) : archiveUnfiledFolderName(language));
        folders.set(diaryId, folder);
      }
      return folder;
    };

    const diaryCount = new Set(entries.map((entry) => entry.diaryId)).size;
    const omitted = videosOverBudget(entries);
    paths.allocate('README', '.md');
    await zip.addFile('README.md', renderArchiveReadme(language, entries.length, diaryCount, exportedOn, omitted.listed));

    for (const entry of entries) {
      const date = entryDate(entry.date);
      const yearFolder = `${folderFor(entry.diaryId)}/${date.slice(0, 4)}`;
      const fileName = entry.title ? `${date} ${safeArchiveName(entry.title, '')}`.trim() : date;
      const markdownPath = paths.allocate(`${yearFolder}/${fileName}`, '.md');
      const links: ArchiveLink[] = [];

      for (const attachment of entry.attachments ?? []) {
        if (omitted.ids.has(attachment.id)) {
          continue;
        }
        let data: Buffer;
        try {
          // Each upload was within its type's limit at the time (never above the highest an admin may set); the check
          // guards against objects replaced in storage
          data = await this.attachmentsService.getFileBuffer(attachment.storedFilename, storedSizeCeilingFor(attachment.mimetype));
        } catch (error) {
          this.logger.warn(`Leaving attachment ${attachment.id} out of the archive: ${(error as Error).message}`);
          continue;
        }
        const { stem, extension } = splitExtension(attachment.originalFilename);
        const attachmentPath = paths.allocate(`${yearFolder}/attachments/${date}-${safeArchiveName(stem, 'file')}`, extension);
        await zip.addFile(attachmentPath, data, { compress: false });
        links.push({
          id: attachment.id,
          path: attachmentPath.slice(yearFolder.length + 1),
          name: attachment.originalFilename,
          mimetype: attachment.mimetype,
          transcript: attachment.transcript,
        });
      }

      const diaryName = entry.diaryId === null ? null : (diaryNames.get(entry.diaryId) ?? null);
      const author = writers?.get(entry.id);
      const archived = { ...entry, date, ...(author === undefined ? {} : { author }) };
      await zip.addFile(markdownPath, renderArchiveEntry(archived, diaryName, links));
    }

    await zip.finish();
  }
}
