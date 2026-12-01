/** Anything that runs a query: a data source, a repository or a query runner. */
interface DownloadQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/**
 * The writer's shared diaries for their data download (ADR 0026): each diary they own or were invited to write in,
 * with its owner, their role and whether they accepted; for a diary they own, who else is in it. The entries they
 * wrote there are with their other entries; another member's entries are that member's.
 */
export async function collectSharedDiariesForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT d.id AS "diaryId", d.name AS "diaryName", owner.username AS "owner", m.role, m.status,
            m.created_at AS "invitedAt", m.joined_at AS "joinedAt",
            CASE WHEN m.role = 'owner' THEN (
              SELECT COALESCE(json_agg(json_build_object('username', cu.username, 'status', c.status,
                                                         'invitedAt', c.created_at, 'joinedAt', c.joined_at)
                                       ORDER BY c.created_at, c.id), '[]'::json)
                FROM diary_members c JOIN users cu ON cu.id = c.user_id
               WHERE c.diary_id = d.id AND c.role = 'coWriter'
            ) END AS "coWriters"
       FROM diary_members m
       JOIN diaries d ON d.id = m.diary_id
       JOIN users owner ON owner.id = d.user_id
      WHERE m.user_id = $1
      ORDER BY m.created_at, m.id`,
    [userId],
  )) as Array<Record<string, unknown>>;
}
