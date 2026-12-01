import { IsString, IsOptional, IsIn, Matches, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { StrictBoolean, StrictInt, WritersDay } from '@/common/validation';
import { MAX_BOOK_DEDICATION_LENGTH, MAX_BOOK_EPIGRAPH_LENGTH } from '@/common/utils/book-pages.util';
import { BOOK_INTERIOR_THEMES, type BookInteriorTheme } from '@/common/utils/book-interior.util';
import { BookSourceQueryDto, BookVersionSourceDto } from './book-source.dto';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class BookQueryDto extends BookSourceQueryDto {
  @ApiPropertyOptional({
    description:
      'Diary ID to build a journal book from (source=journal): one of the writer’s own, or one shared with them. The ' +
      'owner’s book of a shared diary holds every member’s entries they may reach, each naming its writer, and is ' +
      'never woven or framed by AI (`400 BOOK_AI_SHARED_ENTRIES`); a co-writer’s holds their own entries only',
  })
  @IsOptional()
  @StrictInt()
  diaryId?: number;

  @ApiPropertyOptional({
    description: 'Book output format',
    enum: ['pdf', 'epub', 'html', 'md'],
    default: 'pdf',
  })
  @IsOptional()
  @IsIn(['pdf', 'epub', 'html', 'md'])
  format?: 'pdf' | 'epub' | 'html' | 'md';

  @ApiPropertyOptional({ description: 'Book title (defaults to the diary or saved search name)' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({
    description: 'Author name shown on the title page (defaults to the username)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  author?: string;

  @ApiPropertyOptional({
    description:
      'A short dedication on its own page after the title page; line breaks are kept. Longer than ' +
      `${MAX_BOOK_DEDICATION_LENGTH} characters (once trimmed) is a 400 BOOK_DEDICATION_TOO_LONG`,
    maxLength: MAX_BOOK_DEDICATION_LENGTH,
    example: 'For Marie, who listened.',
  })
  @IsOptional()
  @IsString()
  dedication?: string;

  @ApiPropertyOptional({
    description:
      'A short epigraph (a quotation and who said it) on its own page after the dedication; line breaks ' +
      `are kept. Longer than ${MAX_BOOK_EPIGRAPH_LENGTH} characters (once trimmed) is a 400 BOOK_EPIGRAPH_TOO_LONG`,
    maxLength: MAX_BOOK_EPIGRAPH_LENGTH,
    example: 'We do not remember days, we remember moments.\n— Cesare Pavese',
  })
  @IsOptional()
  @IsString()
  epigraph?: string;

  @ApiPropertyOptional({
    description:
      'End the book with an "About this book" page: the dates of its first and last entries, how many entries it ' +
      'holds, and the writer’s day it was made on (`today`)',
    default: false,
  })
  @IsOptional()
  @StrictBoolean()
  closingPage?: boolean;

  @ApiPropertyOptional({ description: 'Journal books: only include entries on or after this date (YYYY-MM-DD)' })
  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'dateFrom must be in YYYY-MM-DD format' })
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Journal books: only include entries on or before this date (YYYY-MM-DD)' })
  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'dateTo must be in YYYY-MM-DD format' })
  dateTo?: string;

  @ApiPropertyOptional({
    description: 'Chapter ordering: alphabetical, by entry count, or by first entry date',
    enum: ['alpha', 'entries', 'chrono'],
    default: 'alpha',
  })
  @IsOptional()
  @IsIn(['alpha', 'entries', 'chrono'])
  chapterOrder?: 'alpha' | 'entries' | 'chrono';

  @ApiPropertyOptional({
    description:
      'Chapter grouping mode: tags, calendar years, calendar months, one chapter for the whole book, or one per ' +
      'life era (each entry in the shortest era that covers its date; includeUntagged adds an "Other" chapter ' +
      'for entries outside every era)',
    enum: ['tags', 'year', 'month', 'single', 'eras'],
    default: 'tags',
  })
  @IsOptional()
  @IsIn(['tags', 'year', 'month', 'single', 'eras'])
  chapterMode?: 'tags' | 'year' | 'month' | 'single' | 'eras';

  @ApiPropertyOptional({
    description: 'Place entries in every matching tag chapter, or only in their first tag chapter',
    enum: ['all', 'first'],
    default: 'all',
  })
  @IsOptional()
  @IsIn(['all', 'first'])
  tagScope?: 'all' | 'first';

  @ApiPropertyOptional({
    description: 'Comma-separated list of tags to use as chapters (defaults to all tags)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  tags?: string;

  @ApiPropertyOptional({
    description: 'Add a final chapter for entries without tags (tag chapters) or outside every life era (era chapters)',
    default: true,
  })
  @IsOptional()
  @StrictBoolean()
  includeUntagged?: boolean;

  @ApiPropertyOptional({ description: 'Show entry dates inside chapters', default: true })
  @IsOptional()
  @StrictBoolean()
  includeDates?: boolean;

  @ApiPropertyOptional({ description: 'Include a table of contents', default: true })
  @IsOptional()
  @StrictBoolean()
  includeToc?: boolean;

  @ApiPropertyOptional({
    description:
      'Print each entry\'s place (its name, else its coordinates in the writer\'s language) under its date. Places ' +
      'are private, so books leave them out unless asked; AI-woven chapters, which list no entries, never show them',
    default: false,
  })
  @IsOptional()
  @StrictBoolean()
  includeLocation?: boolean;

  @ApiPropertyOptional({
    description:
      "Use AI to weave each chapter's entries into flowing prose (requires a configured AI key)",
    default: true,
  })
  @IsOptional()
  @StrictBoolean()
  narrative?: boolean;

  @ApiPropertyOptional({
    description: 'Add AI-generated introductions and summaries around each chapter',
    default: false,
  })
  @IsOptional()
  @StrictBoolean()
  chapterFraming?: boolean;

  @ApiPropertyOptional({
    description: 'AI weaving mode for narrative chapters',
    enum: ['strict', 'creative'],
    default: 'strict',
  })
  @IsOptional()
  @IsIn(['strict', 'creative'])
  weavingMode?: 'strict' | 'creative';

  @ApiPropertyOptional({
    description: 'Color palette for the generated book cover',
    enum: ['classic', 'ocean', 'forest', 'rose'],
    default: 'classic',
  })
  @IsOptional()
  @IsIn(['classic', 'ocean', 'forest', 'rose'])
  coverTheme?: 'classic' | 'ocean' | 'forest' | 'rose';

  @ApiPropertyOptional({
    description:
      'Interior theme of the pages: standard (sans-serif type, the usual margins, chapters opening at the top of ' +
      'their page), elegant (serif type, wider margins, chapters opening a quarter of the way down, centred under ' +
      'a short rule, photos narrower and centred) or large-print (larger type with more space between lines, ' +
      'ragged right, taller photos). It sets the PDF\'s pages and, through their style sheet, the HTML and EPUB; ' +
      'Markdown has no layout of its own',
    enum: BOOK_INTERIOR_THEMES,
    default: 'standard',
  })
  @IsOptional()
  @IsIn(BOOK_INTERIOR_THEMES)
  interiorTheme?: BookInteriorTheme;

  @ApiPropertyOptional({
    description: 'Embed eligible image attachments from entries in the generated book',
    default: false,
  })
  @IsOptional()
  @StrictBoolean()
  embedImages?: boolean;

  @ApiPropertyOptional({
    example: '2026-10-31',
    format: 'date',
    description: 'The writer’s own day (the UTC day or the one before or after it): the book’s date and file name, and the end of an ongoing life era; the server’s UTC day when left out',
  })
  @IsOptional()
  @WritersDay()
  today?: string;
}

export class BookUploadQueryDto extends BookQueryDto {
  @ApiProperty({
    description: 'Connected cloud provider',
    enum: ['google_drive', 'onedrive', 'dropbox'],
  })
  @IsIn(['google_drive', 'onedrive', 'dropbox'])
  provider: 'google_drive' | 'onedrive' | 'dropbox';
}

export class BookChapterPreviewDto {
  @ApiProperty()
  title: string;

  @ApiProperty()
  entryCount: number;

  @ApiProperty({ description: 'Date of the first entry in the chapter' })
  firstDate: string;

  @ApiProperty({ description: 'Date of the last entry in the chapter' })
  lastDate: string;
}

export class BookPreviewResponseDto {
  @ApiProperty()
  title: string;

  @ApiProperty({ required: false })
  author?: string;

  @ApiProperty()
  chapterCount: number;

  @ApiProperty({ description: 'Total number of entry placements across chapters' })
  entryCount: number;

  @ApiProperty({ type: [BookChapterPreviewDto] })
  chapters: BookChapterPreviewDto[];
}

export class BookVersionsQueryDto extends PickType(BookSourceQueryDto, ['source', 'savedSearchId'] as const) {
  @ApiPropertyOptional({ description: 'Diary ID whose journal book history should be listed' })
  @IsOptional()
  @StrictInt()
  diaryId?: number;
}

export class BookVersionResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  versionNumber: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ required: false })
  author?: string;

  @ApiProperty({ enum: ['pdf', 'epub', 'html', 'md'] })
  format: 'pdf' | 'epub' | 'html' | 'md';

  @ApiProperty()
  filename: string;

  @ApiProperty()
  chapterCount: number;

  @ApiProperty()
  entryCount: number;

  @ApiProperty()
  addedEntryCount: number;

  @ApiProperty({ type: [String] })
  addedChapterTitles: string[];

  @ApiProperty({
    type: BookVersionSourceDto,
    description: 'Where the version’s entries came from',
    example: { kind: 'savedSearch', savedSearchId: 4, savedSearchName: 'Family favorites' },
  })
  source: BookVersionSourceDto;

  @ApiProperty()
  createdAt: string;
}
