/** Anything that runs a query: a data source, a repository or a query runner. */
interface DownloadQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/**
 * The other diaries the writer's entries are shown in besides their home, for their data download (ADR 0027): one
 * row per entry and diary, the recycle bin's entries included, with when it was added.
 */
export async function collectEntryDiariesForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT ed.entry_id AS "entryId", ed.diary_id AS "diaryId", d.name AS "diaryName", ed.created_at AS "addedAt"
       FROM entry_diaries ed
       JOIN entries e ON e.id = ed.entry_id
       JOIN diaries d ON d.id = ed.diary_id
      WHERE e.user_id = $1
      ORDER BY ed.entry_id, ed.diary_id`,
    [userId],
  )) as Array<Record<string, unknown>>;
}
