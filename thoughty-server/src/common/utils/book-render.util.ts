import { BOOK_COVER_PALETTES } from './book-cover-style.util';
import { bookImageDataUri, escapeBookImageMarkdownText, type EmbeddedBookImage } from './book-image.util';
import { bookEntryMarkdown, inlineImageCaption, layoutBookEntry } from './book-inline-image.util';
import { escapeHtml } from './sanitize.util';
import { bookClosingPageLines, bookPageMarkdownLines, escapeBookMarkdownText } from './book-pages.util';
import { bookCopy, formatBookDate, type BookLanguage } from './book-language.util';
import { bookInteriorStyle } from './book-interior.util';
import {
  type Book,
  type BookChapter,
  type BookEntry,
  bookEntryByline,
  bookEntryHeading,
  formatBookEntryDate,
  type RenderBookOptions,
} from './book-model.util';

/**
 * Render a book as a single Markdown document with title page and chapter headings.
 */
export function renderBookMarkdown(book: Book, options: RenderBookOptions = {}): string {
  const includeDates = options.includeDates !== false;
  const includeToc = options.includeToc !== false;
  const copy = bookCopy(book.language);
  const madeOn = formatBookDate(book.generatedAt, book.language);
  const lines: string[] = [];

  if (book.cover) {
    const palette = BOOK_COVER_PALETTES[book.cover.theme];
    lines.push(
      `<div style="padding:4em 2em;text-align:center;background:${palette.background};color:${palette.foreground};border-top:12px solid ${palette.accent}">`,
    );
    if (book.cover.image) {
      const source = `data:${book.cover.image.mimeType};base64,${book.cover.image.data.toString('base64')}`;
      lines.push(`<img src="${source}" alt="${escapeHtml(copy.coverAlt(book.title))}" style="max-width:100%;max-height:24em" />`);
    }
    lines.push(`<h1>${escapeHtml(book.title)}</h1>`);
    if (book.author) {
      lines.push(`<p><em>${escapeHtml(copy.byAuthor(book.author))}</em></p>`);
    }
    lines.push(`<p>${escapeHtml(madeOn)}</p>`, '</div>', '');
  } else {
    lines.push(`# ${book.title}`, '');
    if (book.author) {
      lines.push(`*${copy.byAuthor(book.author)}*`, '');
    }
    lines.push(`*${madeOn}*`, '');
  }
  for (const text of [book.dedication, book.epigraph]) {
    if (text) {
      lines.push('---', '', ...bookPageMarkdownLines(text), '');
    }
  }

  if (includeToc && book.chapters.length > 0) {
    lines.push(`## ${copy.tableOfContents}`, '');
    book.chapters.forEach((chapter, index) => {
      lines.push(`${index + 1}. ${chapter.title}`);
    });
    lines.push('');
  }

  for (const [index, chapter] of book.chapters.entries()) { renderMarkdownChapter(lines, chapter, index, includeDates, book.language); }
  if (book.closingPage) {
    lines.push('---', '', `## ${copy.closingHeading}`, '');
    for (const line of bookClosingPageLines(book)) {
      lines.push(line, '');
    }
  }

  return lines.join('\n');
}

function renderMarkdownEntryImages(
  lines: string[],
  entry: BookEntry,
  language: BookLanguage | undefined,
  images: EmbeddedBookImage[] = entry.images ?? [],
): void {
  for (const image of images) {
    const source = bookImageDataUri(image);
    if (source) {
      const name = escapeBookImageMarkdownText(image.name);
      lines.push(`![${name}](${source})`, String.raw`*${formatBookDate(entry.date, language)} \- ${name}*`, '');
    }
  }
}

/**
 * Render a book as a standalone printable HTML document.
 */
export function renderBookHtml(book: Book, options: RenderBookOptions = {}): string {
  const includeDates = options.includeDates !== false;
  const includeToc = options.includeToc !== false;
  const coverPalette = BOOK_COVER_PALETTES[book.cover?.theme ?? 'classic'];
  const coverImage = book.cover?.image
    ? `data:${book.cover.image.mimeType};base64,${book.cover.image.data.toString('base64')}`
    : undefined;
  const copy = bookCopy(book.language);
  const parts: string[] = [
    '<!DOCTYPE html>',
    `<html lang="${book.language ?? 'en'}">`,
    '<head>',
    '<meta charset="utf-8">',
    `<title>${escapeHtml(book.title)}</title>`,
    '<style>',
    'body{font-family:Georgia,serif;max-width:42em;margin:0 auto;padding:2em;line-height:1.6;color:#222}',
    '.title-page{text-align:center;min-height:46em;padding:5em 2em;box-sizing:border-box;page-break-after:always}',
    '.cover-image{display:block;max-width:100%;max-height:24em;margin:0 auto 2.5em;object-fit:contain}',
    '.title-page h1{font-size:2.4em;margin-bottom:0.4em}',
    '.title-page .author{font-style:italic;font-size:1.2em}',
    '.title-page .date{color:#666;margin-top:2em}',
    '.toc{page-break-after:always}',
    '.toc ol{line-height:2}',
    '.chapter{page-break-before:always}',
    '.chapter h2{border-bottom:1px solid #ccc;padding-bottom:0.3em}',
    '.chapter-framing{font-style:italic;color:#444;margin:1.4em 0}',
    '.chapter-summary{border-top:1px solid #ccc;padding-top:1em}',
    '.entry{margin-bottom:1.6em}',
    '.entry-date{color:#888;font-size:0.85em;margin-bottom:0.3em}',
    '.entry-place{color:#888;font-size:0.85em;font-style:italic;margin:-0.2em 0 0.3em}',
    '.entry-title{font-size:1.15em;margin:0 0 0.4em}',
    '.entry-content{white-space:pre-wrap}',
    '.entry-image{margin:1.2em 0;text-align:center}',
    '.entry-image img{display:block;max-width:100%;max-height:34em;margin:0 auto;object-fit:contain}',
    '.entry-image figcaption{color:#666;font-size:0.8em;margin-top:0.4em}',
    '.inline-image{white-space:normal}',
    '.dedication,.epigraph{min-height:30em;padding:10em 3em 0;box-sizing:border-box;font-style:italic;page-break-after:always}',
    '.dedication{text-align:center;font-size:1.15em}',
    '.epigraph{max-width:28em;margin:0 auto}',
    '.dedication p,.epigraph p{white-space:pre-line}',
    '.closing-page{page-break-before:always;padding-top:10em;text-align:center;color:#444}',
    ...[bookInteriorStyle(book.interior).css].filter(Boolean),
    '</style>',
    '</head>',
    '<body>',
    `<div class="title-page" style="background:${coverPalette.background};color:${coverPalette.foreground};border-top:12px solid ${coverPalette.accent}">`,
  ];

  if (coverImage) {
    parts.push(`<img class="cover-image" src="${coverImage}" alt="${escapeHtml(copy.coverAlt(book.title))}">`);
  }
  parts.push(
    `<h1>${escapeHtml(book.title)}</h1>`,
  );

  if (book.author) {
    parts.push(`<p class="author">${escapeHtml(copy.byAuthor(book.author))}</p>`);
  }
  parts.push(`<p class="date">${escapeHtml(formatBookDate(book.generatedAt, book.language))}</p>`, '</div>');
  renderHtmlBookPage(parts, 'dedication', book.dedication);
  renderHtmlBookPage(parts, 'epigraph', book.epigraph);

  if (includeToc && book.chapters.length > 0) {
    parts.push('<nav class="toc">', `<h2>${escapeHtml(copy.tableOfContents)}</h2>`, '<ol>');
    book.chapters.forEach((chapter, index) => {
      parts.push(`<li><a href="#chapter-${index + 1}">${escapeHtml(chapter.title)}</a></li>`);
    });
    parts.push('</ol>', '</nav>');
  }

  for (const [index, chapter] of book.chapters.entries()) { renderHtmlChapter(parts, chapter, index, includeDates, book.language); }
  if (book.closingPage) {
    parts.push(
      '<section class="closing-page">',
      `<h2>${escapeHtml(copy.closingHeading)}</h2>`,
      ...bookClosingPageLines(book).map((line) => `<p>${escapeHtml(line)}</p>`),
      '</section>',
    );
  }

  parts.push('</body>', '</html>');
  return parts.join('\n');
}

/** The dedication or epigraph on its own page; each paragraph keeps its line breaks. */
function renderHtmlBookPage(parts: string[], kind: 'dedication' | 'epigraph', text: string | undefined): void {
  if (!text) {
    return;
  }
  const paragraphs = text.split('\n\n').map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`);
  parts.push(`<section class="${kind}">`, ...paragraphs, '</section>');
}

function renderHtmlEntryImages(
  parts: string[],
  entry: BookEntry,
  language: BookLanguage | undefined,
  images: EmbeddedBookImage[] = entry.images ?? [],
): void {
  for (const image of images) {
    const source = bookImageDataUri(image);
    if (source) {
      parts.push(
        '<figure class="entry-image">',
        `<img src="${source}" alt="${escapeHtml(image.name)}">`,
        `<figcaption>${escapeHtml(formatBookDate(entry.date, language))} - ${escapeHtml(image.name)}</figcaption>`,
        '</figure>',
      );
    }
  }
}

function renderMarkdownChapter(
  lines: string[],
  chapter: BookChapter,
  index: number,
  includeDates: boolean,
  language: BookLanguage | undefined,
): void {
  const copy = bookCopy(language);
  lines.push(`## ${copy.chapterHeading(index + 1, chapter.title)}`, '');
  if (chapter.introduction) {
    lines.push(`### ${copy.introduction}`, '', chapter.introduction, '');
  }
  if (chapter.narrative) {
    lines.push(chapter.narrative, '');
    for (const entry of chapter.entries) {
      renderMarkdownEntryImages(lines, entry, language);
    }
  } else {
    for (const entry of chapter.entries) {
      const heading = bookEntryHeading(entry, includeDates, language);
      if (heading) {
        lines.push(`### ${heading}`, '');
      }
      const byline = bookEntryByline(entry, language);
      if (byline) {
        lines.push(`*${escapeBookMarkdownText(byline)}*`, '');
      }
      const { content, trailing } = bookEntryMarkdown(entry);
      lines.push(content, '');
      renderMarkdownEntryImages(lines, entry, language, trailing);
    }
  }
  if (chapter.summary) {
    lines.push(`### ${copy.chapterSummary}`, '', chapter.summary, '');
  }

}

function renderHtmlChapter(
  parts: string[],
  chapter: BookChapter,
  index: number,
  includeDates: boolean,
  language: BookLanguage | undefined,
): void {
  const copy = bookCopy(language);
  parts.push(
    `<section class="chapter" id="chapter-${index + 1}">`,
    `<h2>${escapeHtml(copy.chapterHeading(index + 1, chapter.title))}</h2>`,
  );
  if (chapter.introduction) {
    parts.push(
      '<aside class="chapter-framing chapter-introduction">',
      `<h3>${escapeHtml(copy.introduction)}</h3>`,
      `<p>${escapeHtml(chapter.introduction)}</p>`,
      '</aside>',
    );
  }
  if (chapter.narrative) {
    parts.push(`<div class="entry-content">${escapeHtml(chapter.narrative)}</div>`);
    for (const entry of chapter.entries) {
      renderHtmlEntryImages(parts, entry, language);
    }
  } else {
    for (const entry of chapter.entries) {
      parts.push('<article class="entry">');
      if (includeDates) {
        parts.push(`<div class="entry-date">${escapeHtml(formatBookEntryDate(entry, language))}</div>`);
      }
      const byline = bookEntryByline(entry, language);
      if (byline) {
        parts.push(`<div class="entry-place">${escapeHtml(byline)}</div>`);
      }
      if (entry.title) {
        parts.push(`<h3 class="entry-title">${escapeHtml(entry.title)}</h3>`);
      }
      const { segments, trailing } = layoutBookEntry(entry);
      const content = segments.map((segment) => (segment.type === 'text'
        ? escapeHtml(segment.text)
        : `<figure class="entry-image inline-image"><img src="${bookImageDataUri(segment.image)}" alt="${escapeHtml(segment.alt)}"><figcaption>${escapeHtml(inlineImageCaption(segment))}</figcaption></figure>`));
      parts.push(`<div class="entry-content">${content.join('')}</div>`, '</article>');
      renderHtmlEntryImages(parts, entry, language, trailing);
    }
  }
  if (chapter.summary) {
    parts.push(
      '<aside class="chapter-framing chapter-summary">',
      `<h3>${escapeHtml(copy.chapterSummary)}</h3>`,
      `<p>${escapeHtml(chapter.summary)}</p>`,
      '</aside>',
    );
  }
  parts.push('</section>');

}
