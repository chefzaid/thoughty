import { normalizeEmbeddedBookImages } from './book-image.util';
import { compareSameDayEntries, normalizeEntryTitle, normalizeTimeOfDay } from './entry-order.util';
import {
  type Book,
  type BookChapter,
  type BookEntry,
  type BuildBookOptions,
  type ChapterMode,
  type ChapterOrder,
  type TagScope,
} from './book-model.util';
import { compareErasChronologically, mostSpecificEra, type BookEra } from './book-era.util';
import { bookCopy, formatBookMonth, formatBookPlace, type BookLanguage } from './book-language.util';
import { writersDayOr } from './writers-day.util';

// The book model and its Markdown and HTML renderers live in their own modules; this one builds
// books from entries and stays the entry point for all three.
export * from './book-model.util';
export * from './book-render.util';
export * from './book-era.util';

interface BookEntryInput {
  id?: number;
  date: string | Date;
  index: number;
  title?: string | null;
  timeOfDay?: string | null;
  tags: string[];
  content: string;
  format?: 'plain' | 'markdown';
  locationName?: string | null;
  /** Who wrote it, in a book or a document of a whole shared diary (empty for a former member whose account is gone). */
  writer?: string;
  latitude?: number | null;
  longitude?: number | null;
  attachments?: Array<{
    id: number;
    originalFilename: string;
    storedFilename: string;
    mimetype: string;
    size: number;
    posterFilename?: string | null;
    posterSize?: number | null;
  }>;
}

function normalizeDate(date: string | Date): string {
  return date instanceof Date ? date.toISOString().split('T')[0] : String(date).split('T')[0];
}

function sortChronologically(entries: BookEntry[]): BookEntry[] {
  return [...entries].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    return dateCompare === 0 ? compareSameDayEntries(a, b) : dateCompare;
  });
}

/** The entry as the book holds it; its place only when the book is made with places, in the book's language. */
function normalizeBookEntry(input: BookEntryInput, options: Pick<BuildBookOptions, 'includeLocation' | 'language'>): BookEntry {
  const place = options.includeLocation === true
    ? formatBookPlace({ name: input.locationName, latitude: input.latitude, longitude: input.longitude }, options.language)
    : undefined;
  return {
    id: input.id,
    date: normalizeDate(input.date),
    index: input.index,
    title: normalizeEntryTitle(input.title),
    timeOfDay: normalizeTimeOfDay(input.timeOfDay),
    tags: input.tags || [],
    content: input.content || '',
    format: input.format === 'markdown' ? 'markdown' : 'plain',
    images: normalizeEmbeddedBookImages(input.attachments),
    ...(place ? { place } : {}),
    ...(input.writer === undefined ? {} : { writer: input.writer }),
  };
}

function resolveEntryChapterTags(
  entry: BookEntry,
  tagScope: TagScope,
  tagFilter?: Set<string>,
): string[] {
  const entryTags = tagScope === 'first' ? entry.tags.slice(0, 1) : entry.tags;
  return tagFilter ? entryTags.filter((tag) => tagFilter.has(tag.toLowerCase())) : entryTags;
}

function addEntryToChapter(chapterMap: Map<string, BookChapter>, tag: string, entry: BookEntry): void {
  const chapter = chapterMap.get(tag.toLowerCase());
  if (chapter) {
    chapter.entries.push(entry);
  } else {
    chapterMap.set(tag.toLowerCase(), { title: tag, entries: [entry] });
  }
}

function compareChapters(a: BookChapter, b: BookChapter, order: ChapterOrder): number {
  switch (order) {
    case 'entries':
      return b.entries.length - a.entries.length || a.title.localeCompare(b.title);
    case 'chrono':
      return a.entries[0].date.localeCompare(b.entries[0].date) || a.title.localeCompare(b.title);
    default:
      return a.title.localeCompare(b.title);
  }
}

function createDateChapterTitle(date: string, mode: 'year' | 'month', language?: BookLanguage): string {
  return mode === 'year' ? date.slice(0, 4) : formatBookMonth(date.slice(0, 7), language);
}

type CalendarChapterMode = Exclude<ChapterMode, 'tags' | 'eras'>;

/** The chapter an entry belongs to when chapters follow the calendar; a single chapter takes the book's title. */
function chronologicalChapter(
  entry: BookEntry,
  mode: CalendarChapterMode,
  bookTitle: string,
  language?: BookLanguage,
): { key: string; title: string } {
  if (mode === 'single') {
    return { key: 'single', title: bookTitle };
  }
  const key = mode === 'year' ? entry.date.slice(0, 4) : entry.date.slice(0, 7);
  return { key, title: createDateChapterTitle(entry.date, mode, language) };
}

function buildChronologicalBook(
  entries: BookEntryInput[],
  options: BuildBookOptions & { chapterMode: CalendarChapterMode },
): Book {
  const normalized = entries.map((entry) => normalizeBookEntry(entry, options)).filter((entry) => entry.content.trim());
  const chapterMap = new Map<string, BookChapter>();

  for (const entry of sortChronologically(normalized)) {
    const { key, title } = chronologicalChapter(entry, options.chapterMode, options.title, options.language);
    const chapter = chapterMap.get(key);
    if (chapter) {
      chapter.entries.push(entry);
    } else {
      chapterMap.set(key, { title, entries: [entry] });
    }
  }

  return {
    title: options.title,
    author: options.author,
    generatedAt: writersDayOr(options.today),
    chapters: [...chapterMap.values()],
    language: options.language,
  };
}

/**
 * One chapter per life era, in the eras' order, each entry in the most specific era that covers its
 * date; entries outside every era go to a last "Other" chapter unless it is left out. Eras without
 * entries have no chapter.
 */
function buildEraBook(entries: BookEntryInput[], options: BuildBookOptions): Book {
  const eras = [...(options.eras ?? [])].sort(compareErasChronologically);
  const generatedAt = writersDayOr(options.today);
  const byEra = new Map<BookEra, BookEntry[]>();
  const outside: BookEntry[] = [];

  for (const entry of sortChronologically(entries.map((item) => normalizeBookEntry(item, options)).filter((item) => item.content.trim()))) {
    const era = mostSpecificEra(eras, entry.date, generatedAt);
    if (era) {
      byEra.set(era, [...(byEra.get(era) ?? []), entry]);
    } else {
      outside.push(entry);
    }
  }

  const chapters: BookChapter[] = eras
    .filter((era) => byEra.has(era))
    .map((era) => ({ title: era.name, entries: byEra.get(era)! }));
  if (options.includeUntagged !== false && outside.length > 0) {
    chapters.push({ title: bookCopy(options.language).outsideErasChapter, entries: outside });
  }

  return { title: options.title, author: options.author, generatedAt, chapters, language: options.language };
}

/**
 * Group journal entries into book chapters: one chapter per tag by default, per calendar year or
 * month, per life era, or a single chapter titled after the book. Entries inside a chapter are
 * connected chronologically to read as a narrative.
 */
export function buildBook(entries: BookEntryInput[], options: BuildBookOptions): Book {
  if (options.chapterMode === 'year' || options.chapterMode === 'month' || options.chapterMode === 'single') {
    return buildChronologicalBook(entries, { ...options, chapterMode: options.chapterMode });
  }
  if (options.chapterMode === 'eras') {
    return buildEraBook(entries, options);
  }

  const chapterOrder = options.chapterOrder || 'alpha';
  const tagScope = options.tagScope || 'all';
  const includeUntagged = options.includeUntagged !== false;
  const tagFilter = options.tags?.length
    ? new Set(options.tags.map((tag) => tag.toLowerCase()))
    : undefined;

  const chapterMap = new Map<string, BookChapter>();
  const untagged: BookEntry[] = [];

  for (const input of entries) {
    const entry = normalizeBookEntry(input, options);
    if (!entry.content.trim()) {
      continue;
    }

    const matchingTags = resolveEntryChapterTags(entry, tagScope, tagFilter);
    if (matchingTags.length === 0) {
      if (entry.tags.length === 0 && !tagFilter) {
        untagged.push(entry);
      }
      continue;
    }

    for (const tag of matchingTags) {
      addEntryToChapter(chapterMap, tag, entry);
    }
  }

  const chapters = [...chapterMap.values()].map((chapter) => ({
    ...chapter,
    entries: sortChronologically(chapter.entries),
  }));
  chapters.sort((a, b) => compareChapters(a, b, chapterOrder));

  if (includeUntagged && untagged.length > 0) {
    chapters.push({ title: bookCopy(options.language).untaggedChapter, entries: sortChronologically(untagged) });
  }

  return {
    title: options.title,
    author: options.author,
    generatedAt: writersDayOr(options.today),
    chapters,
    language: options.language,
  };
}

/**
 * Group entries chronologically into one chapter per month ("January 2024", "Janvier 2024" in French).
 * Used by the plain document exports (PDF, HTML, EPUB) where the journal is
 * presented as a linear, dated record rather than a tag-based book.
 */
export function buildJournalDocument(
  entries: BookEntryInput[],
  options: { title: string; author?: string; today?: string; language?: BookLanguage },
): Book {
  return buildChronologicalBook(entries, { ...options, chapterMode: 'month' });
}

/**
 * Strip common Markdown syntax so entry content renders cleanly as plain text (e.g. in PDFs).
 */
export function stripMarkdown(content: string): string {
  return content
    .replaceAll(/```[^\n]*\n?/g, '')
    .replaceAll(/^#{1,6}\s+/gm, '')
    .replaceAll(/^[\t ]*>[\t ]?/gm, '')
    .replaceAll(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replaceAll(/\[([^[\]]+)\]\([^)]*\)/g, '$1')
    .replaceAll(/(\*\*|__)(.*?)\1/g, '$2')
    .replaceAll(/([*_])(.*?)\1/g, '$2')
    .replaceAll(/~~(.*?)~~/g, '$1')
    .replaceAll(/`([^`]*)`/g, '$1')
    .replaceAll(/^[\t ]*[-*+][\t ]+/gm, '- ')
    .replaceAll(/^([-*_])\1{2,}\s*$/gm, '');
}
