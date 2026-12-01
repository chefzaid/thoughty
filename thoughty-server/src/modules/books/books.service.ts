import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { apiError, type ApiErrorCode } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/database/entities';
import { AiBookComposerService, type BookWeavingMode } from '@/modules/ai';
import {
  Book,
  buildBook,
  renderBookMarkdown,
  renderBookHtml,
  renderBookPdf,
  renderBookEpub,
  hydrateBookImages,
  inlineImagesToAltText,
  MAX_BOOK_DEDICATION_LENGTH,
  MAX_BOOK_EPIGRAPH_LENGTH,
  normalizeBookPageText,
  bookCopy,
  resolveBookLanguage,
} from '@/common/utils';
import { BookQueryDto, BookPreviewResponseDto } from './dto';
import type { BookVersionManifest, BookVersionSource } from '@/database/entities';
import { createBookCover } from './book-cover.util';
import { AttachmentsService } from '@/modules/attachments';
import { BookEntrySourceService } from './book-entry-source.service';
import { LifeErasService } from '@/modules/life-eras';
import { ConfigService } from '@/modules/config';
import { FeatureFlagsService } from '@/common/feature-flags';

export type BookFormat = 'pdf' | 'epub' | 'html' | 'md';

export interface BookFile {
  content: Buffer | string;
  filename: string;
  contentType: string;
  title: string;
  author?: string;
  sourceManifest: BookVersionManifest;
  /** Where the entries came from, recorded with a saved version. */
  source: BookVersionSource;
}

/** A built book and where its entries came from. */
interface SourcedBook {
  book: Book;
  source: BookVersionSource;
  /** Whether a chapter holds an entry of a diary with AI off or set to ask, which no AI narrative or framing may read. */
  holdsAiOffEntries: boolean;
  /** Whether a chapter holds another member's entry of a shared diary, which no AI of the writer's may read (ADR 0026). */
  holdsOthersEntries: boolean;
}

/** A dedication or epigraph as the book prints it, refused with `code` when it is longer than `maxLength`. */
function bookPageText(text: string | undefined, maxLength: number, code: ApiErrorCode, name: string): string | undefined {
  const normalized = normalizeBookPageText(text);
  if (normalized && normalized.length > maxLength) {
    throw apiError(BadRequestException, code, `The ${name} can be at most ${maxLength} characters long`);
  }
  return normalized;
}

@Injectable()
export class BooksService {
  private readonly logger = new Logger(BooksService.name);

  constructor(
    private readonly entrySource: BookEntrySourceService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly aiBookComposer: AiBookComposerService,
    private readonly attachmentsService: AttachmentsService,
    private readonly lifeEras: LifeErasService,
    private readonly configService: ConfigService,
    private readonly featureFlags: FeatureFlagsService,
  ) {}

  private async resolveAuthor(userId: number, provided?: string): Promise<string | undefined> {
    if (provided?.trim()) {
      return provided.trim();
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    return user?.username;
  }

  private parseTagFilter(tags?: string): string[] | undefined {
    const parsed = tags
      ?.split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    return parsed?.length ? parsed : undefined;
  }

  async buildBookForUser(userId: number, query: BookQueryDto): Promise<Book> {
    return (await this.buildSourcedBook(userId, query)).book;
  }

  private async buildSourcedBook(userId: number, query: BookQueryDto): Promise<SourcedBook> {
    // Checked first, so a refused text costs no query
    const dedication = bookPageText(query.dedication, MAX_BOOK_DEDICATION_LENGTH, 'BOOK_DEDICATION_TOO_LONG', 'dedication');
    const epigraph = bookPageText(query.epigraph, MAX_BOOK_EPIGRAPH_LENGTH, 'BOOK_EPIGRAPH_TOO_LONG', 'epigraph');
    // The book's own words follow the writer's app language, as the opt-in emails do
    const [{ entries, source, defaultTitle, writers }, author, eras, config] = await Promise.all([
      this.entrySource.select(userId, query),
      this.resolveAuthor(userId, query.author),
      query.chapterMode === 'eras' ? this.lifeEras.findAll(userId) : Promise.resolve([]),
      this.configService.getConfig(userId),
    ]);
    const language = resolveBookLanguage(config.language);

    const title = query.title?.trim() || defaultTitle || bookCopy(language).defaultBookTitle;

    // A book of a whole shared diary names who wrote each entry
    const book = buildBook(writers ? entries.map((entry) => ({ ...entry, writer: writers.get(entry.id) ?? '' })) : entries, {
      title,
      author,
      chapterMode: query.chapterMode,
      chapterOrder: query.chapterOrder,
      tagScope: query.tagScope,
      includeUntagged: query.includeUntagged,
      tags: this.parseTagFilter(query.tags),
      eras,
      today: query.today,
      language,
      includeLocation: query.includeLocation === true,
    });
    // A diary that asks before each AI request is left out of AI weaving as well: a whole book has no single text to show
    const aiOffIds = new Set(entries.filter((entry) => entry.diaryAiOff || entry.diaryAiAsk).map((entry) => entry.id));
    // Only a book of a shared diary its writer owns holds other members' entries (it names their writers)
    const othersIds = new Set(writers ? entries.filter((entry) => entry.userId !== userId).map((entry) => entry.id) : []);
    const holds = (ids: Set<number>) => book.chapters.some((chapter) => chapter.entries.some((entry) => ids.has(entry.id ?? 0)));
    return {
      book: { ...book, dedication, epigraph, closingPage: query.closingPage === true },
      source,
      holdsAiOffEntries: holds(aiOffIds),
      holdsOthersEntries: holds(othersIds),
    };
  }

  async preview(userId: number, query: BookQueryDto): Promise<BookPreviewResponseDto> {
    const book = await this.buildBookForUser(userId, {
      ...query,
      embedImages: false,
    });

    return {
      title: book.title,
      author: book.author,
      chapterCount: book.chapters.length,
      entryCount: book.chapters.reduce((sum, chapter) => sum + chapter.entries.length, 0),
      chapters: book.chapters.map((chapter) => ({
        title: chapter.title,
        entryCount: chapter.entries.length,
        firstDate: chapter.entries[0].date,
        lastDate: chapter.entries.at(-1)?.date ?? chapter.entries[0].date,
      })),
    };
  }

  private async composeNarratives(
    userId: number,
    book: Book,
    mode: BookWeavingMode,
  ): Promise<void> {
    await this.featureFlags.assertEnabled('ai');
    if (!(await this.aiBookComposer.isConfigured(userId))) {
      throw apiError(BadRequestException, 'BOOK_AI_NARRATIVE_KEY_REQUIRED');
    }

    for (const chapter of book.chapters) {
      chapter.narrative = await this.aiBookComposer.composeBookChapter(
        userId,
        chapter.title,
        chapter.entries.map((entry) => ({ date: entry.date, content: inlineImagesToAltText(entry.content) })),
        mode,
      );
    }
  }

  private async composeChapterFraming(userId: number, book: Book): Promise<void> {
    await this.featureFlags.assertEnabled('ai');
    if (!(await this.aiBookComposer.isConfigured(userId))) {
      throw apiError(BadRequestException, 'BOOK_AI_FRAMING_KEY_REQUIRED');
    }

    for (const chapter of book.chapters) {
      const framing = await this.aiBookComposer.composeChapterFraming(
        userId,
        chapter.title,
        chapter.entries.map((entry) => ({ date: entry.date, content: inlineImagesToAltText(entry.content) })),
      );
      chapter.introduction = framing.introduction;
      chapter.summary = framing.summary;
    }
  }

  async export(
    userId: number,
    query: BookQueryDto,
    coverImage?: Express.Multer.File,
  ): Promise<BookFile> {
    const { book, source, holdsAiOffEntries, holdsOthersEntries } = await this.buildSourcedBook(userId, query);
    const wovenByAi = query.narrative !== false || query.chapterFraming === true;
    if (holdsOthersEntries && wovenByAi) {
      throw apiError(BadRequestException, 'BOOK_AI_SHARED_ENTRIES');
    }
    if (holdsAiOffEntries && wovenByAi) {
      throw apiError(BadRequestException, 'BOOK_AI_DIARY_OFF');
    }
    book.cover = createBookCover(query.coverTheme, coverImage);
    book.interior = query.interiorTheme;
    if (query.narrative !== false) {
      await this.composeNarratives(userId, book, query.weavingMode ?? 'strict');
    }
    if (query.chapterFraming === true) {
      await this.composeChapterFraming(userId, book);
    }
    if (query.embedImages === true) {
      await hydrateBookImages(book, (storedFilename, maxBytes) => this.attachmentsService.getFileBuffer(storedFilename, maxBytes), this.logger);
    }
    const format: BookFormat = query.format || 'pdf';
    const renderOptions = {
      includeDates: query.includeDates,
      includeToc: query.includeToc,
    };

    const titleLabel = book.title.replaceAll(/[^a-zA-Z0-9_-]/g, '_') || 'book';

    let content: Buffer | string;
    let extension: string;
    let contentType: string;

    switch (format) {
      case 'md':
        content = renderBookMarkdown(book, renderOptions);
        extension = 'md';
        contentType = 'text/markdown; charset=utf-8';
        break;
      case 'html':
        content = renderBookHtml(book, renderOptions);
        extension = 'html';
        contentType = 'text/html; charset=utf-8';
        break;
      case 'epub':
        content = await renderBookEpub(book, renderOptions);
        extension = 'epub';
        contentType = 'application/epub+zip';
        break;
      default:
        try {
          content = await renderBookPdf(book, renderOptions);
        } catch (error) {
          if (coverImage) {
            throw apiError(BadRequestException, 'BOOK_COVER_INVALID', 'Cover image could not be decoded.');
          }
          throw error;
        }
        extension = 'pdf';
        contentType = 'application/pdf';
        break;
    }

    return {
      content,
      filename: `thoughty_book_${titleLabel}_${book.generatedAt}.${extension}`,
      contentType,
      title: book.title,
      author: book.author,
      sourceManifest: {
        chapters: book.chapters.map((chapter) => ({
          title: chapter.title,
          entryIds: chapter.entries
            .map((entry) => entry.id)
            .filter((id): id is number => typeof id === 'number'),
        })),
      },
      source,
    };
  }
}
