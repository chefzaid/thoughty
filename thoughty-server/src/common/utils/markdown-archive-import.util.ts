import { posix } from 'node:path';
import { normalizeEntryTitle, normalizeTimeOfDay } from './entry-order.util';
import { importedAlsoIn, importedVisibility, moodFields, type ParsedEntry } from './file-converter-entry.util';
import { parseFrontMatter } from './front-matter.util';

/** A file of the archive an imported entry gets back as an attachment. */
export interface ArchiveImportFile {
  /** Its path in the archive. */
  readonly path: string;
  /** The name it had in Thoughty. */
  readonly name: string;
  /** Its type as the archive lists it, or as its extension says for an archive that lists none; null when unknown. */
  readonly mimetype: string | null;
  readonly transcript?: string;
}

/**
 * An entry of the archive: what the import saves (its text places its pictures as `attachment:archive-file-<n>`, the
 * position of the file in `files`, until each is stored) and the files to attach to it, in the archive's order.
 */
export interface ArchiveImportEntry {
  readonly entry: Omit<ParsedEntry, 'index'>;
  readonly files: readonly ArchiveImportFile[];
}

const ENTRY_DATE = /^\d{4}-\d{2}-\d{2}$/;
const LINK_PARAGRAPH = /^!?\[((?:\\.|[^\\\]\n])*)\]\(<([^<>\n]+)>\)$/;
const PLACED_IMAGE = /!\[((?:\\.|[^\\\]\n])*)\]\(<([^<>\n]+)>\)/g;
const QUOTE_LINE = /^>(?: |$)/;

/** The types files may be stored as, by extension, for an archive written before it listed them. */
const TYPES_BY_EXTENSION: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
  txt: 'text/plain',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  weba: 'audio/webm',
  webm: 'video/webm',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
};

/** The placeholder an imported entry's text holds for its `position`-th file until the file is stored. */
export function archiveFileReference(position: number): string {
  return `archive-file-${position}`;
}

/** The position of the file a placeholder written by {@link archiveFileReference} names, or null for any other name. */
export function archiveFilePosition(fileName: string | null): number | null {
  const match = /^archive-file-(\d{1,9})$/.exec(fileName ?? '');
  return match ? Number(match[1]) : null;
}

function typeByExtension(name: string): string | null {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? (TYPES_BY_EXTENSION[name.slice(dot + 1).toLowerCase()] ?? null) : null;
}

function unescapeLinkText(text: string): string {
  return text.replaceAll(/\\(.)/g, '$1');
}

/**
 * The archive path a link of the entry at `markdownPath` points at, when the archive holds it; null for a link that
 * leaves the archive (`..` past its root, an absolute path or a URL) or names a file it does not hold.
 */
function resolveLink(markdownPath: string, target: string, archiveHas: (path: string) => boolean): string | null {
  const candidates = [target];
  try {
    candidates.push(decodeURIComponent(target));
  } catch {
    // Not percent-encoded
  }
  for (const candidate of candidates) {
    if (candidate.startsWith('/') || candidate.includes('\\') || /^[a-z][\w+.-]*:/i.test(candidate)) {
      continue;
    }
    const path = posix.normalize(posix.join(posix.dirname(markdownPath), candidate));
    if (path !== '..' && !path.startsWith('../') && archiveHas(path)) {
      return path;
    }
  }
  return null;
}

interface ListedFile {
  readonly name: string;
  readonly type: string | null;
  readonly inline: boolean;
}

/** The files the front matter lists (`attachments`), by archive path; null for an archive written before the list. */
function listedFiles(value: unknown, markdownPath: string, archiveHas: (path: string) => boolean): Map<string, ListedFile> | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const files = new Map<string, ListedFile>();
  for (const item of value as unknown[]) {
    const record = (item ?? {}) as Record<string, unknown>;
    const path = typeof record.path === 'string' ? resolveLink(markdownPath, record.path, archiveHas) : null;
    if (path && !files.has(path)) {
      files.set(path, {
        name: typeof record.name === 'string' && record.name.trim() ? record.name.trim() : posix.basename(path),
        type: typeof record.type === 'string' ? record.type : null,
        inline: record.inline === true,
      });
    }
  }
  return files;
}

/** The text of a Thoughty entry file without the links to its files the export adds after it, and those files. */
function splitTrailingFiles(
  body: string,
  isTrailing: (path: string) => boolean,
  resolve: (target: string) => string | null,
): { content: string; trailing: { path: string; name: string; transcript?: string }[] } {
  const paragraphs = body.trim().split('\n\n');
  const trailing: { path: string; name: string; transcript?: string }[] = [];
  const linkOf = (paragraph: string | undefined) => {
    const match = paragraph === undefined ? null : LINK_PARAGRAPH.exec(paragraph);
    const path = match ? resolve(match[2]) : null;
    return match && path && isTrailing(path) ? { path, name: unescapeLinkText(match[1]) } : null;
  };

  let end = paragraphs.length;
  while (end > 0) {
    const last = paragraphs[end - 1];
    const quoted = last.split('\n').every((line) => QUOTE_LINE.test(line));
    const transcribed = quoted ? linkOf(paragraphs[end - 2]) : null;
    if (transcribed) {
      const transcript = last.split('\n').map((line) => line.replace(QUOTE_LINE, '')).join('\n').trim();
      trailing.unshift({ ...transcribed, ...(transcript && { transcript }) });
      end -= 2;
      continue;
    }
    const link = linkOf(last);
    if (!link) {
      break;
    }
    trailing.unshift(link);
    end -= 1;
  }
  return { content: paragraphs.slice(0, end).join('\n\n').trim(), trailing };
}

function textField(fields: ReadonlyMap<string, unknown>, key: string): string | undefined {
  const value = fields.get(key);
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() || undefined : undefined;
}

function listField(fields: ReadonlyMap<string, unknown>, key: string): string[] {
  const value = fields.get(key);
  const items = Array.isArray(value) ? value : [];
  return items.filter((item) => typeof item === 'string' || typeof item === 'number').map((item) => String(item).trim()).filter(Boolean);
}

/** The entry fields of a Thoughty front matter; the writer (`author`) and the sealing date are read past. */
function entryFields(fields: ReadonlyMap<string, unknown>, date: string): Omit<ParsedEntry, 'index' | 'content'> {
  const title = normalizeEntryTitle(textField(fields, 'title'));
  const time = normalizeTimeOfDay(textField(fields, 'time'));
  const diary = textField(fields, 'diary');
  const visibility = importedVisibility(textField(fields, 'visibility'));
  return {
    date,
    ...(title && { title }),
    ...(time && { timeOfDay: time }),
    ...moodFields(fields.get('mood'), listField(fields, 'feelings')),
    tags: [...new Set(listField(fields, 'tags'))],
    format: textField(fields, 'format') === 'plain' ? 'plain' : 'markdown',
    ...(visibility && { visibility }),
    ...(diary && { diaryName: diary }),
    ...importedAlsoIn(listField(fields, 'also_in')),
    ...(fields.get('favorite') === true && { isFavorite: true }),
    ...(fields.get('archived') === true && { isArchived: true }),
  };
}

/**
 * One entry file of a Thoughty Markdown archive: its front matter (date, title, time, diary, also_in, mood, feelings,
 * tags, visibility, format, favorite, archived), its text, and its files. The files are those the front matter lists
 * with their names and types, or, in an archive written before that list, those its links point at with types from
 * their extensions. The links the export adds after the text (with a recording's transcript quoted under it) are taken
 * off, and pictures the text places point at their file until it is stored. Null for a Markdown file that is not an
 * entry (the README, a note without a `date`), or an entry with neither text nor files.
 */
export function parseArchiveEntryFile(
  markdown: string,
  markdownPath: string,
  archiveHas: (path: string) => boolean,
): ArchiveImportEntry | null {
  const document = parseFrontMatter(markdown);
  const date = document ? textField(document.fields, 'date') : undefined;
  if (!document || !date || !ENTRY_DATE.test(date) || Number.isNaN(Date.parse(date))) {
    return null;
  }

  const fields = entryFields(document.fields, date);
  const resolve = (target: string) => resolveLink(markdownPath, target, archiveHas);
  const listed = listedFiles(document.fields.get('attachments'), markdownPath, archiveHas);
  const { content: text, trailing } = splitTrailingFiles(document.body, (path) => (listed ? listed.get(path)?.inline === false : true), resolve);

  const files: ArchiveImportFile[] = [];
  const positionOf = (path: string, name: string): number => {
    const known = files.findIndex((file) => file.path === path);
    if (known !== -1) {
      return known;
    }
    const entry = listed?.get(path);
    files.push({ path, name: entry?.name ?? name, mimetype: entry?.type ?? typeByExtension(name) });
    return files.length - 1;
  };
  // The files in the order the archive lists them, which is the order they were added in, even those no link points at
  for (const [path, file] of listed ?? []) {
    positionOf(path, file.name);
  }

  let content = text;
  if (fields.format === 'markdown') {
    content = text.replaceAll(PLACED_IMAGE, (raw: string, alt: string, target: string) => {
      const path = resolve(target);
      if (!path || (listed && !listed.get(path)?.inline)) {
        return raw;
      }
      return `![${alt}](attachment:${archiveFileReference(positionOf(path, posix.basename(path)))})`;
    });
  }
  for (const file of trailing) {
    const position = positionOf(file.path, file.name);
    if (file.transcript) {
      files[position] = { ...files[position], transcript: file.transcript };
    }
  }

  if (!content && files.length === 0) {
    return null;
  }
  return { entry: { ...fields, content }, files };
}
