import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { APP_LIMITS, MEBIBYTE } from '@/common/app-settings/app-limits';
import {
  parseArchiveEntryFile,
  readZipDirectory,
  readZipEntry,
  ZipFormatError,
  ZipLimitError,
  ZipUnsafePathError,
  type ArchiveImportFile,
  type ParsedEntry,
  type ZipEntry,
  type ZipLimits,
  type ZipSource,
} from '@/common/utils';

/** The largest entry file an archive import reads: the size of a text import. */
export const MAX_ARCHIVE_TEXT_BYTES = 5 * MEBIBYTE;

/**
 * What a Markdown archive may hold before anything in it is unpacked (docs/security.md, "Archive imports"): files and
 * folders (an import takes 10,000 entries, each with a few files), what all its files unpack to, and what one file
 * unpacks to, the largest attachment any limit lets in.
 */
export const ARCHIVE_IMPORT_LIMITS: ZipLimits = {
  maxEntries: 30_000,
  maxTotalBytes: 512 * MEBIBYTE,
  maxEntryBytes: APP_LIMITS.uploadVideoMb.max * MEBIBYTE,
};

/** An entry of the archive, numbered in its day, with its files. */
export interface ArchiveEntryToImport {
  readonly entry: ParsedEntry;
  readonly files: readonly ArchiveImportFile[];
}

export interface ThoughtyArchive {
  readonly entries: ArchiveEntryToImport[];
  /** The archive's files, by path, to unpack each one as its entry gets it. */
  readonly files: ReadonlyMap<string, ZipEntry>;
}

function isEntryFile(entry: ZipEntry): boolean {
  return entry.name.toLowerCase().endsWith('.md') && !entry.name.split('/').includes('__MACOSX');
}

/** The API error for what the reader refused, or the error itself when it is not the reader's. */
function archiveError(error: unknown): unknown {
  if (error instanceof ZipLimitError) {
    return apiError(PayloadTooLargeException, 'IMPORT_ARCHIVE_TOO_LARGE', error.message);
  }
  if (error instanceof ZipUnsafePathError) {
    return apiError(BadRequestException, 'IMPORT_ARCHIVE_UNSAFE', error.message);
  }
  if (error instanceof ZipFormatError) {
    return apiError(BadRequestException, 'IMPORT_ARCHIVE_INVALID', error.message);
  }
  return error;
}

/** One file of the archive, unpacked within its declared size, or the API error that refuses the archive. */
export async function unpackArchiveFile(source: ZipSource, entry: ZipEntry): Promise<Buffer> {
  try {
    return await readZipEntry(source, entry);
  } catch (error) {
    throw archiveError(error);
  }
}

/**
 * The entries of a Thoughty Markdown archive, in the order the archive holds them (the export's: by day, then by
 * number in the day), each numbered in its day in that order, with the files it links to. The directory is checked
 * first (`ARCHIVE_IMPORT_LIMITS`, paths, methods), then each entry file is unpacked, never past 5 MB. An archive
 * without one Thoughty entry is refused (`IMPORT_ARCHIVE_NOT_THOUGHTY`).
 */
export async function readThoughtyArchive(source: ZipSource): Promise<ThoughtyArchive> {
  let directory: ZipEntry[];
  try {
    directory = await readZipDirectory(source, ARCHIVE_IMPORT_LIMITS);
  } catch (error) {
    throw archiveError(error);
  }
  const files = new Map(directory.map((entry) => [entry.name, entry]));
  const entries: ArchiveEntryToImport[] = [];
  const numbers = new Map<string, number>();

  for (const file of directory.filter(isEntryFile)) {
    if (file.size > MAX_ARCHIVE_TEXT_BYTES) {
      throw apiError(PayloadTooLargeException, 'IMPORT_ARCHIVE_TOO_LARGE', `${file.name} is larger than a text import`);
    }
    const markdown = (await unpackArchiveFile(source, file)).toString('utf8');
    const parsed = parseArchiveEntryFile(markdown, file.name, (path) => files.has(path));
    if (!parsed) {
      continue;
    }
    const index = (numbers.get(parsed.entry.date) ?? 0) + 1;
    numbers.set(parsed.entry.date, index);
    entries.push({ entry: { ...parsed.entry, index }, files: parsed.files });
  }

  if (entries.length === 0) {
    throw apiError(BadRequestException, 'IMPORT_ARCHIVE_NOT_THOUGHTY');
  }
  return { entries, files };
}
