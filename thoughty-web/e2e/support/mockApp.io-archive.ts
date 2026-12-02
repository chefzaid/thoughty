import { crc32, inflateRawSync } from "node:zlib";
import type { Request } from "@playwright/test";
import type { MockEntry } from "./mockApp.shared";

// Thoughty's Markdown archive as the mock API writes and reads it: a ZIP file with a Markdown file per entry, whose
// front matter the API's `renderArchiveEntry` writes and `parseArchiveEntryFile` reads, and the entry's files beside it.

/** An entry read from an archive, with the files it lists. */
export interface MockArchiveEntry {
  date: string;
  title?: string;
  mood?: number;
  tags: string[];
  content: string;
  format: "plain" | "markdown";
  visibility?: "public" | "private";
  alsoInNames: string[];
  favorite: boolean;
  archived: boolean;
  files: Array<{ name: string; type: string; size: number }>;
}

function zip(files: ReadonlyArray<{ name: string; data: Buffer }>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const { name, data } of files) {
    const nameBytes = Buffer.from(name, "utf8");
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x0800, 6);
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(nameBytes.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt32LE(crc32(data), 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(header, nameBytes, data);
    centrals.push(central, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

/** The archive of the entries, as the export makes it: a README, then each entry's files and its Markdown file. */
export function buildMockArchive(
  entries: MockEntry[],
  diaryNameOf: (entry: MockEntry) => string | undefined,
  alsoInOf: (entry: MockEntry) => string[],
): Buffer {
  const files = [{ name: "README.md", data: Buffer.from("# Thoughty export\n") }];
  for (const entry of entries) {
    const folder = `${diaryNameOf(entry) ?? "No diary"}/${entry.date.slice(0, 4)}`;
    const attachments = (entry.attachments ?? []).map((attachment) => ({
      path: `attachments/${entry.date}-${attachment.original_filename}`,
      name: attachment.original_filename,
      type: attachment.mimetype,
    }));
    for (const attachment of attachments) {
      files.push({ name: `${folder}/${attachment.path}`, data: Buffer.from(`bytes of ${attachment.name}`) });
    }
    const frontMatter = [
      ...(entry.title ? [`title: ${JSON.stringify(entry.title)}`] : []),
      `date: ${entry.date}`,
      ...(diaryNameOf(entry) ? [`diary: ${JSON.stringify(diaryNameOf(entry))}`] : []),
      ...(alsoInOf(entry).length > 0 ? [`also_in: ${JSON.stringify(alsoInOf(entry))}`] : []),
      ...(entry.mood ? [`mood: ${entry.mood}`] : []),
      `tags: ${JSON.stringify(entry.tags)}`,
      `visibility: ${entry.visibility}`,
      `format: ${entry.format ?? "plain"}`,
      ...(entry.is_favorite ? ["favorite: true"] : []),
      ...(entry.is_archived ? ["archived: true"] : []),
      ...(attachments.length > 0 ? [`attachments: ${JSON.stringify(attachments)}`] : []),
    ];
    const links = attachments.map((attachment) => `[${attachment.name}](<${attachment.path}>)`);
    const markdown = `---\n${frontMatter.join("\n")}\n---\n\n${[entry.content.trim(), ...links].filter(Boolean).join("\n\n")}\n`;
    files.push({ name: `${folder}/${entry.date} ${entry.id}.md`, data: Buffer.from(markdown) });
  }
  return zip(files);
}

function unzip(archive: Buffer): Map<string, Buffer> | null {
  const files = new Map<string, Buffer>();
  let at = 0;
  while (at + 30 <= archive.length && archive.readUInt32LE(at) === 0x04034b50) {
    const method = archive.readUInt16LE(at + 8);
    const compressedSize = archive.readUInt32LE(at + 18);
    const nameLength = archive.readUInt16LE(at + 26);
    const start = at + 30 + nameLength + archive.readUInt16LE(at + 28);
    const name = archive.toString("utf8", at + 30, at + 30 + nameLength);
    const data = archive.subarray(start, start + compressedSize);
    files.set(name, method === 8 ? inflateRawSync(data) : data);
    at = start + compressedSize;
  }
  return files.size > 0 ? files : null;
}

function frontMatterOf(markdown: string): { fields: Map<string, unknown>; body: string } | null {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(markdown.replaceAll("\r\n", "\n"));
  if (!match) return null;
  const fields = new Map<string, unknown>();
  for (const line of match[1].split("\n")) {
    const field = /^(\w+):\s*(.*)$/.exec(line);
    if (!field) continue;
    try {
      fields.set(field[1], JSON.parse(field[2]));
    } catch {
      fields.set(field[1], field[2]);
    }
  }
  return { fields, body: match[2] };
}

/** The entries of a Thoughty Markdown archive, `invalid` for a file that is not a ZIP, `empty` for one without entries. */
export function readMockArchive(archive: Buffer): MockArchiveEntry[] | "invalid" | "empty" {
  const files = unzip(archive);
  if (!files) return "invalid";
  const entries: MockArchiveEntry[] = [];
  for (const [name, data] of files) {
    const document = name.endsWith(".md") ? frontMatterOf(data.toString("utf8")) : null;
    const date = document?.fields.get("date");
    if (!document || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const field = (key: string) => document.fields.get(key);
    const folder = name.slice(0, name.lastIndexOf("/") + 1);
    const listed = (Array.isArray(field("attachments")) ? field("attachments") : []) as Array<{ path: string; name: string; type: string }>;
    const paths = new Set(listed.map((file) => file.path));
    const content = document.body.trim().split("\n\n").filter((paragraph) => !paths.has(/\(<([^>]+)>\)$/.exec(paragraph)?.[1] ?? "")).join("\n\n");
    entries.push({
      date,
      ...(typeof field("title") === "string" ? { title: field("title") as string } : {}),
      ...(typeof field("mood") === "number" ? { mood: field("mood") as number } : {}),
      tags: (field("tags") as string[] | undefined) ?? [],
      content,
      format: field("format") === "plain" ? "plain" : "markdown",
      ...(field("visibility") === "public" ? { visibility: "public" as const } : { visibility: "private" as const }),
      alsoInNames: (field("also_in") as string[] | undefined) ?? [],
      favorite: field("favorite") === true,
      archived: field("archived") === true,
      files: listed.map((file) => ({ name: file.name, type: file.type, size: files.get(`${folder}${file.path}`)?.length ?? 0 })),
    });
  }
  return entries.length > 0 ? entries : "empty";
}

/** The file and the form fields of a multipart request, its bytes kept as they are. */
export function readArchiveUpload(request: Request): { file: Buffer | null; fields: Record<string, string> } {
  const boundary = /boundary=(?:"([^"]+)"|([^;]+))/.exec(request.headers()["content-type"] ?? "");
  const body = request.postDataBuffer();
  const fields: Record<string, string> = {};
  let file: Buffer | null = null;
  if (!boundary || !body) return { file, fields };
  const separator = Buffer.from(`--${boundary[1] ?? boundary[2]}`);
  let at = body.indexOf(separator);
  while (at !== -1) {
    const next = body.indexOf(separator, at + separator.length);
    if (next === -1) break;
    const part = body.subarray(at + separator.length + 2, next - 2);
    const headerEnd = part.indexOf("\r\n\r\n");
    const headers = part.subarray(0, headerEnd).toString("utf8");
    const data = part.subarray(headerEnd + 4);
    const name = /name="([^"]+)"/.exec(headers)?.[1] ?? "";
    if (/filename="/.test(headers)) {
      file = data;
    } else {
      fields[name] = data.toString("utf8");
    }
    at = next;
  }
  return { file, fields };
}
