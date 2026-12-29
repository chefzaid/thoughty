import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { readableEntrySql } from '@/common/content-lock';
import { entryInDiarySql } from '@/common/entry-diaries';
import { apiError } from '@/common/errors';
import {
  CsvSyntaxError,
  ForeignCsvError,
  findDuplicates,
  isThoughtyCsv,
  parseCsvFile,
  parseJsonFile,
  parseMarkdownFile,
  parseTextFile,
  type FormatConfig,
  type ParsedEntry,
} from '@/common/utils';
import type { Entry } from '@/database/entities';

export const MAX_IMPORT_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_ENTRIES_PER_IMPORT = 10000;

export function validateImportContent(content: string): void {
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

/**
 * The entries of a file: a Thoughty CSV export (by its header, and required when `format` says the file is CSV),
 * JSON, Markdown (`# YYYY-MM-DD` headings), or the writer's text format.
 */
export function parseImportContent(
  content: string,
  formatConfig: FormatConfig,
  format?: 'csv',
): ParsedEntry[] {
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

/** Loads the writer's readable entries (optionally scoped to a diary) for duplicate detection. */
export function loadExistingEntriesForDuplicateCheck(
  entryRepository: Repository<Entry>,
  userId: number,
  diaryId?: number,
): Promise<Entry[]> {
  const qb = entryRepository
    .createQueryBuilder('e')
    .where('e.user_id = :userId', { userId })
    .andWhere(readableEntrySql(userId));

  if (diaryId) {
    qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
  }

  return qb.getMany();
}

/** Indices of `parsedEntries` that duplicate existing journal entries (O(N) lookup via Map). */
export async function findDuplicateEntryIndices(
  entryRepository: Repository<Entry>,
  userId: number,
  parsedEntries: ParsedEntry[],
  diaryId?: number,
): Promise<Set<number>> {
  const existingEntries = await loadExistingEntriesForDuplicateCheck(entryRepository, userId, diaryId);
  const duplicates = findDuplicates(parsedEntries, existingEntries);
  const indexByEntry = new Map(parsedEntries.map((entry, index) => [entry, index]));
  const duplicatesToSkip = new Set<number>();

  for (const duplicate of duplicates) {
    const index = indexByEntry.get(duplicate.imported);
    if (index !== undefined) {
      duplicatesToSkip.add(index);
    }
  }

  return duplicatesToSkip;
}

/** Counts live entries per YYYY-MM-DD date in a single grouped query so bulk imports avoid N+1 `COUNT(*)` calls. */
export async function countEntriesByDate(
  entryRepository: Repository<Entry>,
  userId: number,
  dates: readonly string[],
): Promise<Map<string, number>> {
  const uniqueDates = [...new Set(dates)];
  if (uniqueDates.length === 0) {
    return new Map();
  }

  const rows: Array<{ date: string; count: string }> = await entryRepository
    .createQueryBuilder('e')
    .select(`to_char(e.date, 'YYYY-MM-DD')`, 'date')
    .addSelect('COUNT(*)', 'count')
    .where('e.user_id = :userId', { userId })
    .andWhere('e.date IN (:...dates)', { dates: uniqueDates })
    .groupBy('e.date')
    .getRawMany();
  return new Map(rows.map((row) => [row.date, Number(row.count)]));
}
