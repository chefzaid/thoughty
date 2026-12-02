import { DEFAULT_FORMAT_CONFIG, sortEntries } from "./mockApp.shared";
import { buildExportBody, parseImportedEntries } from "./mockApp.io-formats";
import { isMockCsv, parseMockCsv } from "./mockApp.io-csv";
import { diaryOf } from "./mockApp.routes.entry-diaries";
import { fulfillApiError, fulfillJson, readQueryFlag, type RouteContext } from "./mockApp.route-utils";
import { importedInlineImages } from "./mockApp.routes.attachments";
import { exportedAlsoIn, linkImportedEntries } from "./mockApp.import-diaries";
import type { MockEntry } from "./mockApp.shared";
import { ownEntries, ownEntriesOn } from "./mockApp.social-shared";

export async function handleIoRoutes({
  route,
  request,
  url,
  pathname,
  searchParams,
  state,
}: RouteContext): Promise<boolean> {
  if (pathname === "/api/io/format") {
    // The saved settings over the defaults, as the API fills them in
    const formatConfig = () => ({ ...DEFAULT_FORMAT_CONFIG, ...(state.lastFormatPayload as object | null) });
    if (request.method() === "POST") {
      state.lastFormatPayload = request.postDataJSON();
      await fulfillJson(route, { success: true, config: formatConfig() });
      return true;
    }

    await fulfillJson(route, formatConfig());
    return true;
  }

  if (pathname === "/api/io/preview") {
    const payload = request.postDataJSON() as { content: string; format?: "csv" };
    state.lastPreviewPayload = payload;
    const importedEntries = readImportedFile(payload);
    if (!importedEntries) {
      await fulfillApiError(route, 400, "IMPORT_CSV_NOT_THOUGHTY", "This CSV file is not a Thoughty export");
      return true;
    }

    await fulfillJson(route, {
      entries: importedEntries.map((entry, index) => ({
        date: entry.date,
        index: entry.index ?? index + 1,
        tags: entry.tags,
        content: entry.content,
        format: entry.format || "plain",
        ...(entry.visibility ? { visibility: entry.visibility } : {}),
      })),
      totalCount: importedEntries.length,
      duplicates: [],
      duplicateCount: 0,
    });
    return true;
  }

  if (pathname === "/api/io/import") {
    const payload = request.postDataJSON() as {
      content: string;
      diaryId?: number | null;
      format?: "csv";
    };
    state.lastImportPayload = payload;
    const importedEntries = readImportedFile(payload);
    if (!importedEntries) {
      await fulfillApiError(route, 400, "IMPORT_CSV_NOT_THOUGHTY", "This CSV file is not a Thoughty export");
      return true;
    }
    const importedAt = new Date().toISOString();
    const named: { entry: MockEntry; names: string[] }[] = [];

    for (const imported of importedEntries) {
      const sameDayEntries = ownEntriesOn(state, imported.date);
      const entry: MockEntry = {
        id: state.nextEntryId++,
        date: imported.date,
        index: sameDayEntries.length + 1,
        content: importedInlineImages(imported.content, imported.format),
        tags: imported.tags,
        visibility: imported.visibility || "private",
        format: imported.format || "plain",
        diaryId: payload.diaryId ?? 1,
        importedAt,
        ...(imported.title ? { title: imported.title } : {}),
        ...(imported.mood ? { mood: imported.mood } : {}),
        ...(imported.is_favorite ? { is_favorite: true } : {}),
        ...(imported.is_archived ? { is_archived: true } : {}),
      };
      state.entries.push(entry);
      named.push({ entry, names: imported.alsoInNames });
    }

    state.entries = sortEntries(state.entries);

    await fulfillJson(route, {
      success: true,
      importedCount: importedEntries.length,
      skippedCount: 0,
      totalProcessed: importedEntries.length,
      ...linkImportedEntries(state, named),
    });
    return true;
  }

  if (pathname === "/api/io/export") {
    state.lastExportRequestUrl = url;
    const { body, contentType, extension } = buildExportBody(
      ownEntries(state),
      searchParams.get("format"),
      readQueryFlag(searchParams, "includeVisibility", false),
      readQueryFlag(searchParams, "includeLocation", false),
      (entry) => exportedAlsoIn(state, entry),
      (entry) => (entry.diaryId ? diaryOf(state, entry.diaryId)?.name : undefined),
    );

    await route.fulfill({
      status: 200,
      contentType,
      headers: {
        // Named after the writer's day the app sends, as the API names it
        "Content-Disposition": `attachment; filename="thoughty_export_${searchParams.get("today")}.${extension}"`,
      },
      body,
    });
    return true;
  }

  return false;
}

type ImportedFileEntry = ReturnType<typeof parseImportedEntries>[number];

/** A file's entries: a Thoughty CSV export (by its header, and required for a file sent as CSV), else JSON; null for a CSV file that is not Thoughty's. */
function readImportedFile(payload: { content: string; format?: "csv" }): ImportedFileEntry[] | null {
  if (payload.format !== "csv" && !isMockCsv(payload.content)) {
    return parseImportedEntries(payload.content);
  }
  return (
    parseMockCsv(payload.content)?.map(({ alsoInNames, diaryName: _diaryName, favorite, archived, ...entry }) => ({
      ...entry,
      alsoInNames,
      ...(favorite ? { is_favorite: true } : {}),
      ...(archived ? { is_archived: true } : {}),
    })) ?? null
  );
}
