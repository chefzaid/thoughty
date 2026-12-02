import { readArchiveUpload, readMockArchive } from "./mockApp.io-archive";
import { linkImportedEntries } from "./mockApp.import-diaries";
import { fulfillApiError, fulfillJson, type RouteContext } from "./mockApp.route-utils";
import { sortEntries, type MockEntry } from "./mockApp.shared";
import { ownEntriesOn } from "./mockApp.social-shared";

/** What the last archive preview or import received: its diary and duplicate choice, and the archive's size. */
export interface MockArchiveRequest {
  diaryId: number | null;
  skipDuplicates: string | null;
  size: number;
}

/**
 * `POST /api/io/archive/preview` and `POST /api/io/archive/import`: a Thoughty Markdown archive sent whole, its entries
 * imported into the diary chosen (or the default) with their files, the other diaries it names linked again.
 */
export async function handleIoArchiveRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  if ((pathname !== "/api/io/archive/preview" && pathname !== "/api/io/archive/import") || request.method() !== "POST") {
    return false;
  }
  const { file, fields } = readArchiveUpload(request);
  state.lastArchiveRequest = { diaryId: fields.diaryId ? Number(fields.diaryId) : null, skipDuplicates: fields.skipDuplicates ?? null, size: file?.length ?? 0 };
  if (!file?.length) {
    await fulfillApiError(route, 400, "IMPORT_CONTENT_REQUIRED", "File content is required");
    return true;
  }
  const entries = readMockArchive(file);
  if (entries === "invalid") {
    await fulfillApiError(route, 400, "IMPORT_ARCHIVE_INVALID", "This file is not a ZIP archive Thoughty can read");
    return true;
  }
  if (entries === "empty") {
    await fulfillApiError(route, 400, "IMPORT_ARCHIVE_NOT_THOUGHTY", "This ZIP file holds no Thoughty entry");
    return true;
  }

  const fileCount = entries.reduce((sum, entry) => sum + entry.files.length, 0);
  if (pathname === "/api/io/archive/preview") {
    const numbered = new Map<string, number>();
    await fulfillJson(route, {
      entries: entries.map((entry) => {
        const index = (numbered.get(entry.date) ?? 0) + 1;
        numbered.set(entry.date, index);
        return { date: entry.date, index, tags: entry.tags, content: entry.content, format: entry.format, visibility: entry.visibility };
      }),
      totalCount: entries.length,
      duplicates: [],
      duplicateCount: 0,
      fileCount,
    });
    return true;
  }

  const importedAt = new Date().toISOString();
  const named: { entry: MockEntry; names: string[] }[] = [];
  for (const imported of entries) {
    const id = state.nextEntryId++;
    const entry: MockEntry = {
      id,
      date: imported.date,
      index: ownEntriesOn(state, imported.date).length + 1,
      ...(imported.title ? { title: imported.title } : {}),
      ...(imported.mood ? { mood: imported.mood } : {}),
      content: imported.content,
      tags: imported.tags,
      visibility: imported.visibility ?? "private",
      format: imported.format,
      is_favorite: imported.favorite,
      is_archived: imported.archived,
      diaryId: state.lastArchiveRequest.diaryId ?? 1,
      importedAt,
      attachments: imported.files.map((attached, position) => ({
        id: 950 + id * 10 + position,
        original_filename: attached.name,
        stored_filename: `${id}-${attached.name}`,
        mimetype: attached.type,
        size: attached.size,
      })),
    };
    state.entries.push(entry);
    named.push({ entry, names: imported.alsoInNames });
  }
  state.entries = sortEntries(state.entries);

  await fulfillJson(route, {
    success: true,
    importedCount: entries.length,
    skippedCount: 0,
    totalProcessed: entries.length,
    ...linkImportedEntries(state, named),
    attachedCount: fileCount,
    attachmentsSkippedCount: 0,
  });
  return true;
}
