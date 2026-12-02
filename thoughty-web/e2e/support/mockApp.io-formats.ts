import { buildMockArchive } from "./mockApp.io-archive";
import { buildMockCsv } from "./mockApp.io-csv";
import type { MockEntry } from "./mockApp.shared";

// The journal file formats the mock API reads on import and writes on export.

/** The entries of an imported JSON journal (`{ entries }` or a bare list); anything unreadable imports nothing. */
export function parseImportedEntries(
  content: string,
): Array<
  Partial<MockEntry> & { date: string; content: string; tags: string[]; alsoInNames: string[] }
> {
  try {
    const parsed = JSON.parse(content) as
      | { entries?: Array<Record<string, unknown>> }
      | Array<Record<string, unknown>>;
    const entries = Array.isArray(parsed) ? parsed : parsed.entries || [];

    return entries
      .filter(
        (
          entry,
        ): entry is Record<string, unknown> & {
          date: string;
          content: string;
        } =>
          typeof entry.date === "string" && typeof entry.content === "string",
      )
      .map((entry) => ({
        date: entry.date,
        content: entry.content,
        tags: Array.isArray(entry.tags)
          ? entry.tags.filter((tag): tag is string => typeof tag === "string")
          : [],
        visibility: entry.visibility === "public" ? "public" : "private",
        format: entry.format === "markdown" ? "markdown" : "plain",
        alsoInNames: Array.isArray(entry.alsoIn)
          ? entry.alsoIn.filter((name): name is string => typeof name === "string")
          : [],
      }));
  } catch {
    return [];
  }
}

export function buildExportBody(
  entries: MockEntry[],
  format: string | null,
  includeVisibility = false,
  includeLocation = false,
  alsoInOf: (entry: MockEntry) => string[] = () => [],
  diaryNameOf: (entry: MockEntry) => string | undefined = () => undefined,
): { contentType: string; body: string | Buffer; extension: string } {
  if (format === "zip") {
    return { contentType: "application/zip", extension: "zip", body: buildMockArchive(entries, diaryNameOf, alsoInOf) };
  }

  if (format === "csv") {
    return { contentType: "text/csv; charset=utf-8", extension: "csv", body: buildMockCsv(entries, includeVisibility, diaryNameOf, alsoInOf) };
  }

  if (format === "json") {
    return {
      contentType: "application/json",
      extension: "json",
      body: JSON.stringify({
        entries: entries.map((entry) => ({
          date: entry.date,
          index: entry.index,
          tags: entry.tags,
          content: entry.content,
          ...(includeVisibility ? { visibility: entry.visibility } : {}),
          ...(includeLocation && entry.location ? { location: entry.location } : {}),
          format: entry.format || "plain",
          ...(alsoInOf(entry).length > 0 ? { alsoIn: alsoInOf(entry) } : {}),
        })),
      }),
    };
  }

  return {
    contentType: "text/plain; charset=utf-8",
    extension: "txt",
    body: entries
      .map(
        (entry) =>
          `---${entry.date}--[${entry.tags.join(",")}]\n${entry.content}\n\n--------------------------------------------------------------------------------\n`,
      )
      .join("\n"),
  };
}
