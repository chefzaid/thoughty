import {
  buildJournalDocument,
  bookCopy,
  hydrateBookImages,
  inlineImageIds,
  renderBookEpub,
  renderBookHtml,
  renderBookPdf,
  type BookLanguage,
} from '@/common/utils';
import type { Entry } from '@/database/entities';

/** What a reading copy is rendered from: the entries, and who and what the document is of. */
export interface JournalDocumentInput {
  /** The entries, each with its writer when the copy is of a whole shared diary. */
  entries: Array<Entry & { writer?: string }>;
  format: 'pdf' | 'html' | 'epub';
  /** The diary's name, else the journal's title in `language`. */
  diaryName: string | null;
  author?: string;
  today: string;
  language: BookLanguage;
  /** Reads an attachment's file, within the books' image budgets. */
  readFile: (storedFilename: string, maxBytes: number) => Promise<Buffer>;
}

/** A PDF, HTML or EPUB reading copy of the journal, built like a book with one chapter a month. */
export async function renderJournalDocument(
  input: JournalDocumentInput,
): Promise<{ content: string | Buffer; extension: string; contentType: string }> {
  const document = buildJournalDocument(input.entries, {
    title: input.diaryName ?? bookCopy(input.language).defaultJournalTitle,
    author: input.author,
    today: input.today,
    language: input.language,
  });
  // Documents show attachments only where the text places them, within the books' image budgets
  for (const chapter of document.chapters) {
    for (const entry of chapter.entries) {
      const placed = new Set(entry.format === 'markdown' ? inlineImageIds(entry.content) : []);
      entry.images = entry.images?.filter((image) => placed.has(image.id));
    }
  }
  await hydrateBookImages(document, input.readFile);

  switch (input.format) {
    case 'html':
      return { content: renderBookHtml(document), extension: 'html', contentType: 'text/html; charset=utf-8' };
    case 'epub':
      return { content: await renderBookEpub(document), extension: 'epub', contentType: 'application/epub+zip' };
    default:
      return { content: await renderBookPdf(document), extension: 'pdf', contentType: 'application/pdf' };
  }
}
