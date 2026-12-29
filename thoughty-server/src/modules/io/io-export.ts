import type { Repository } from 'typeorm';
import { readableEntrySql } from '@/common/content-lock';
import { entryInDiarySql } from '@/common/entry-diaries';
import { entryWriterName, memberDiaryIdsSql, withoutOthersPlace } from '@/common/shared-diaries';
import {
  bookCopy,
  EMBEDDED_BOOK_IMAGE_TYPES,
  embeddedBookImageCondition,
  generateCsvFile,
  generateJsonFile,
  generateMarkdownFile,
  generateTextFile,
  resolveBookLanguage,
  type BookLanguage,
  type FormatConfig,
} from '@/common/utils';
import type { Diary, Entry, User } from '@/database/entities';
import type { AttachmentsService } from '@/modules/attachments';
import type { ConfigService } from '@/modules/config';
import { joinEntryAuthors } from '@/modules/entries/entry-author';
import { entryReadScope, type SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import type { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { withExportDiaries } from './io-export-diaries';
import { renderJournalDocument } from './io-export-document';

export type TextExportFormat = 'txt' | 'json' | 'md';
export type ExportFormat = TextExportFormat | 'csv' | 'pdf' | 'html' | 'epub';

export interface ExportFile {
  content: string | Buffer;
  filename: string;
  contentType: string;
}

export interface ExportJournalDeps {
  readonly entryRepository: Repository<Entry>;
  readonly diaryRepository: Repository<Diary>;
  readonly userRepository: Repository<User>;
  readonly timeCapsules: TimeCapsuleService;
  readonly attachmentsService: AttachmentsService;
  readonly configService: ConfigService;
  readonly sharedDiaries: SharedDiaryAccessService;
  readonly getFormatConfig: (userId: number) => Promise<FormatConfig>;
}

export interface ExportJournalOptions {
  readonly userId: number;
  readonly diaryId?: number;
  readonly includeVisibility?: boolean;
  readonly format: ExportFormat;
  readonly today: string;
  readonly includeLocation: boolean;
  readonly wholeDiary: boolean;
}

function isDocumentFormat(format: ExportFormat): format is 'pdf' | 'html' | 'epub' {
  return format === 'pdf' || format === 'html' || format === 'epub';
}

/** Another member's entry as an export of a whole shared diary holds it: with its writer, without its place. */
function withWriter(entry: Entry, readerId: number, language: BookLanguage): Entry & { author: string; writer: string } {
  const writer = entryWriterName(entry) ?? bookCopy(language).formerMember;
  return { ...withoutOthersPlace(entry, readerId), author: writer, writer };
}

export async function exportJournalFile(
  deps: ExportJournalDeps,
  { userId, diaryId, includeVisibility, format, today, includeLocation, wholeDiary }: ExportJournalOptions,
): Promise<ExportFile> {
  const [diary, scope, config] = await Promise.all([
    diaryId ? deps.sharedDiaries.readableDiary(userId, diaryId) : null,
    wholeDiary ? deps.sharedDiaries.wholeDiaryScope(userId, diaryId) : entryReadScope(userId, []),
    deps.configService.getConfig(userId),
  ]);
  const language = resolveBookLanguage(config.language);

  // Locked entries stay out unless the request is unlocked; the data download keeps them (with the PIN)
  const qb = deps.entryRepository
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
    : await deps.timeCapsules.reveal(loaded);
  const entries = named ? read.map((entry) => withWriter(entry, userId, language)) : read;

  // Every diary each entry is in: its home when exporting all diaries, and the others it is shown in (ADR 0027)
  const diaries: { id: number; name: string }[] = await deps.diaryRepository.query(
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
      const user = await deps.userRepository.findOne({ where: { id: userId } });
      const document = await renderJournalDocument({
        entries,
        format,
        diaryName: diary?.name ?? null,
        author: user?.username,
        today,
        language,
        readFile: (storedFilename, maxBytes) => deps.attachmentsService.getFileBuffer(storedFilename, maxBytes),
      });
      fileContent = document.content;
      extension = document.extension;
      contentType = document.contentType;
      break;
    }
    default: {
      const formatConfig = await deps.getFormatConfig(userId);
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
