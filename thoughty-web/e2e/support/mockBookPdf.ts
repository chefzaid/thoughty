import { MOCK_BOOK_COPY, type MockBookLanguage } from "./mockBookLanguage";

/** A chapter of the mock book: its title and the text of each entry. */
export interface MockPdfChapter {
  title: string;
  paragraphs: string[];
}

interface MockPdfBook {
  title: string;
  author: string;
  includeToc: boolean;
  chapters: MockPdfChapter[];
  dedication?: string;
  epigraph?: string;
  /** The closing page's lines, under its "About this book" heading, when the book ends with one. */
  closingPage?: string[];
  /** The language of the words the book writes itself; English without one. */
  language?: MockBookLanguage;
}

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 72;
const LINE_HEIGHT = 16;
const WRAP_COLUMNS = 80;
const LINES_PER_PAGE = Math.floor((PAGE_HEIGHT - MARGIN * 2 - 60) / LINE_HEIGHT);

/** The typographic marks that WinAnsiEncoding, the font's encoding, places outside Latin-1. */
const WIN_ANSI_EXTRAS: Record<string, string> = { "\u2018": "\x91", "\u2019": "\x92", "\u201c": "\x93", "\u201d": "\x94", "\u2026": "\x85", "\u2013": "\x96", "\u2014": "\x97", "\u0153": "\x9c", "\u0152": "\x8c" };

/** PDF string literal text in WinAnsiEncoding: Latin-1 and its typographic marks, with its delimiters escaped. */
function pdfText(text: string): string {
  return text
    .replaceAll(/[\u2018\u2019\u201c\u201d\u2026\u2013\u2014\u0153\u0152]/g, (mark) => WIN_ANSI_EXTRAS[mark]!)
    .replaceAll(/[^\x20-\x7e\x85-\x97\x9c\xa0-\xff]/g, "?")
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)");
}

function wrap(text: string): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + word.length + 1 > WRAP_COLUMNS) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface MockPage {
  lines: Array<{ text: string; size: number }>;
}

/** The pages of one chapter: its heading, then its entries, continued on new pages as the server's PDF does. */
function chapterPages(chapter: MockPdfChapter, number: number, language: MockBookLanguage): MockPage[] {
  const lines = [
    { text: MOCK_BOOK_COPY[language].chapterNumber(number), size: 20 },
    { text: chapter.title, size: 16 },
    ...chapter.paragraphs.flatMap((paragraph) => [...wrap(paragraph).map((text) => ({ text, size: 11 })), { text: "", size: 11 }]),
  ];
  const pages: MockPage[] = [];
  for (let start = 0; start < lines.length; start += LINES_PER_PAGE) {
    pages.push({ lines: lines.slice(start, start + LINES_PER_PAGE) });
  }
  return pages;
}

function contentStream(page: MockPage, pageNumber: number): string {
  const commands = ["BT", `${MARGIN} ${PAGE_HEIGHT - MARGIN} Td`];
  for (const line of page.lines) {
    commands.push(`/F1 ${line.size} Tf`, `0 -${Math.max(line.size + 4, LINE_HEIGHT)} Td`, `(${pdfText(line.text)}) Tj`);
  }
  commands.push("ET");
  if (pageNumber > 1) {
    commands.push("BT", "/F1 9 Tf", `${PAGE_WIDTH / 2 - 4} 40 Td`, `(${pageNumber}) Tj`, "ET");
  }
  return commands.join("\n");
}

/** A dedication or epigraph alone on its page, line by line. */
function textPage(text: string): MockPage {
  return { lines: text.split("\n").flatMap((line) => (line.trim() ? wrap(line) : [""]).map((part) => ({ text: part, size: 13 }))) };
}

/**
 * A real, multi-page PDF laid out like the server's book: a title page, its dedication and epigraph
 * pages, a table of contents with chapter page numbers, each chapter starting on a new page, its
 * closing page, page
 * numbers from page 2, one outline item per chapter ("Chapter N: title") pointing at its first page,
 * and the server's named destinations for the book's own pages (`BOOK_PDF_DESTINATIONS`), its own
 * words in the book's language.
 */
export function buildMockBookPdf(book: MockPdfBook): Buffer {
  const language = book.language ?? "en";
  const copy = MOCK_BOOK_COPY[language];
  const pages: MockPage[] = [{ lines: [{ text: book.title, size: 28 }, { text: copy.byAuthor(book.author), size: 14 }] }];
  const named: Array<[string, number]> = [];
  for (const [name, text] of [["dedication", book.dedication], ["epigraph", book.epigraph]] as const) {
    if (text) named.push([name, pages.push(textPage(text)) - 1]);
  }
  const tocIndex = book.includeToc && book.chapters.length > 0 ? pages.push({ lines: [] }) - 1 : -1;
  if (tocIndex >= 0) named.push(["contents", tocIndex]);
  const chapterStarts: number[] = [];
  book.chapters.forEach((chapter, index) => {
    chapterStarts.push(pages.length + 1);
    pages.push(...chapterPages(chapter, index + 1, language));
  });
  if (book.closingPage) {
    named.push(["about", pages.push({ lines: [{ text: copy.closingHeading, size: 16 }, ...book.closingPage.map((text) => ({ text, size: 11 }))] }) - 1]);
  }
  if (tocIndex >= 0) {
    pages[tocIndex] = {
      lines: [
        { text: copy.tableOfContents, size: 20 },
        ...book.chapters.map((chapter, index) => ({ text: `${index + 1}. ${chapter.title} .... ${chapterStarts[index]}`, size: 11 })),
      ],
    };
  }

  // Objects: 1 catalog, 2 pages, 3 font, 4 outline root, then each page and its content, then outline items
  const objects: string[] = [];
  const pageObject = (index: number) => 5 + index * 2;
  const outlineObject = (index: number) => 5 + pages.length * 2 + index;
  const count = book.chapters.length;
  const dests = named.map(([name, index]) => `/${name} [${pageObject(index)} 0 R /XYZ null null null]`).join(" ");
  objects[1] = `<< /Type /Catalog /Pages 2 0 R${count ? " /Outlines 4 0 R /PageMode /UseOutlines" : ""}${dests ? ` /Dests << ${dests} >>` : ""} >>`;
  objects[2] = `<< /Type /Pages /Kids [${pages.map((_, index) => `${pageObject(index)} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[4] = count
    ? `<< /Type /Outlines /First ${outlineObject(0)} 0 R /Last ${outlineObject(count - 1)} 0 R /Count ${count} >>`
    : "<< /Type /Outlines /Count 0 >>";
  pages.forEach((page, index) => {
    const stream = contentStream(page, index + 1);
    objects[pageObject(index)] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${pageObject(index) + 1} 0 R >>`;
    objects[pageObject(index) + 1] = `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`;
  });
  book.chapters.forEach((chapter, index) => {
    const links = [
      index > 0 ? `/Prev ${outlineObject(index - 1)} 0 R` : "",
      index < count - 1 ? `/Next ${outlineObject(index + 1)} 0 R` : "",
    ].filter(Boolean).join(" ");
    objects[outlineObject(index)] =
      `<< /Title (${pdfText(copy.chapterHeading(index + 1, chapter.title))}) /Parent 4 0 R ${links} /Dest [${pageObject(chapterStarts[index]! - 1)} 0 R /XYZ null null null] >>`;
  });

  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let number = 1; number < objects.length; number += 1) {
    offsets[number] = Buffer.byteLength(body, "latin1");
    body += `${number} 0 obj\n${objects[number]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(body, "latin1");
  body += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let number = 1; number < objects.length; number += 1) {
    body += `${String(offsets[number]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
}
