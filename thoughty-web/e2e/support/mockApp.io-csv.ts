import type { MockEntry } from "./mockApp.shared";

// Thoughty's CSV export as the mock API writes and reads it: the columns the API's `generateCsvFile` writes, and the
// header `parseCsvFile` requires (thoughty-server, `common/utils/file-converter-csv*.ts`).

const REQUIRED = ["date", "index", "time", "title", "mood", "feelings", "diary", "tags", "format", "word_count", "reading_time_minutes", "content"];

/** An entry read from a Thoughty CSV file, before the mock imports it. */
export interface MockCsvEntry {
  date: string;
  index: number;
  title?: string;
  mood?: number;
  tags: string[];
  content: string;
  format: "plain" | "markdown";
  visibility?: "public" | "private";
  diaryName?: string;
  alsoInNames: string[];
  favorite: boolean;
  archived: boolean;
}

const cell = (value: string | number | undefined) => {
  const text = value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export function buildMockCsv(
  entries: MockEntry[],
  includeVisibility: boolean,
  diaryNameOf: (entry: MockEntry) => string | undefined,
  alsoInOf: (entry: MockEntry) => string[],
): string {
  const withAlsoIn = entries.some((entry) => alsoInOf(entry).length > 0);
  const withFavorite = entries.some((entry) => entry.is_favorite);
  const withArchived = entries.some((entry) => entry.is_archived);
  const header = [
    "date", "index", "time", "title", "mood", "feelings", "diary", ...(withAlsoIn ? ["also_in"] : []), "tags",
    ...(includeVisibility ? ["visibility"] : []), ...(withFavorite ? ["favorite"] : []), ...(withArchived ? ["archived"] : []),
    "format", "word_count", "reading_time_minutes", "content",
  ];
  const rows = entries.map((entry) => {
    const words = entry.content.trim() ? entry.content.trim().split(/\s+/).length : 0;
    return [
      entry.date, entry.index, entry.time_of_day ?? undefined, entry.title ?? undefined, entry.mood ?? undefined, (entry.feelings ?? []).join(";"),
      diaryNameOf(entry), ...(withAlsoIn ? [alsoInOf(entry).join(";")] : []), entry.tags.join(";"),
      ...(includeVisibility ? [entry.visibility === "public" ? "public" : "private"] : []),
      ...(withFavorite ? [String(entry.is_favorite === true)] : []), ...(withArchived ? [String(entry.is_archived === true)] : []),
      entry.format ?? "plain", words, words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0, entry.content,
    ].map(cell).join(",");
  });
  return [header.join(","), ...rows].join("\r\n");
}

function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let at = 0; at < text.length; at++) {
    const character = text[at];
    if (quoted) {
      if (character === '"' && text[at + 1] === '"') {
        field += '"';
        at++;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[at + 1] === "\n") at++;
      rows.push([...row, field]);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (field || row.length > 0) rows.push([...row, field]);
  return rows;
}

/** The entries of a Thoughty CSV file, or null when its first line is not Thoughty's header. */
export function parseMockCsv(content: string): MockCsvEntry[] | null {
  const [header = [], ...rows] = csvRows(content.replace(/^\uFEFF/, ""));
  const columns = new Map(header.map((name, position) => [name.trim(), position]));
  if (!REQUIRED.every((name) => columns.has(name))) return null;
  const get = (row: string[], name: string) => row[columns.get(name) ?? -1] ?? "";
  const list = (value: string) => value.split(";").map((item) => item.trim()).filter(Boolean);
  return rows
    .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(get(row, "date")) && get(row, "content").trim())
    .map((row) => ({
      date: get(row, "date"),
      index: Number(get(row, "index")) || 1,
      ...(get(row, "title") ? { title: get(row, "title") } : {}),
      ...(get(row, "mood") ? { mood: Number(get(row, "mood")) } : {}),
      tags: list(get(row, "tags")),
      content: get(row, "content").trim(),
      format: get(row, "format") === "markdown" ? "markdown" : "plain",
      ...(get(row, "visibility") ? { visibility: get(row, "visibility") === "public" ? "public" : "private" } : {}),
      ...(get(row, "diary") ? { diaryName: get(row, "diary") } : {}),
      alsoInNames: list(get(row, "also_in")),
      favorite: get(row, "favorite") === "true",
      archived: get(row, "archived") === "true",
    }));
}

/** Whether a text's first line is the header of a Thoughty CSV export. */
export function isMockCsv(content: string): boolean {
  const firstLine = content.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  return REQUIRED.every((name) => firstLine.split(",").includes(name));
}
