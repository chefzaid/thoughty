/**
 * The open reports gathered by entry, for the admin's queue: each entry with its writer, its reasons and how often
 * each was given, the AI results and the reporters' notes (never who sent them), most severe first. Reports of the AI
 * chat shared under the entry join its case, counted apart, with the chat as it is shared now (none once unshared);
 * a reader who reported both counts once. A case ranks by
 * its highest AI severity: high, then medium, then one with a report the pre-check has not read (it may be either),
 * then low, then none; then the most reported, then the oldest.
 */
export const OPEN_CASES_SQL = `
  WITH cases AS (
    SELECT r.entry_id,
           COUNT(DISTINCT COALESCE(r.reporter_id, -r.id))::int AS reporter_count,
           (COUNT(*) FILTER (WHERE r.subject = 'ai_chat'))::int AS ai_chat_report_count,
           MIN(r.created_at) AS first_reported_at,
           GREATEST(
             MAX(CASE r.ai_severity WHEN 'high' THEN 4 WHEN 'medium' THEN 3 WHEN 'low' THEN 1 WHEN 'none' THEN 0 END),
             MAX(CASE WHEN r.ai_status <> 'checked' THEN 2 END)
           ) AS severity_rank,
           MAX(CASE r.ai_severity WHEN 'high' THEN 4 WHEN 'medium' THEN 3 WHEN 'low' THEN 1 WHEN 'none' THEN 0 END)
             AS checked_rank,
           json_agg(json_build_object(
             'reason', r.reason, 'subject', r.subject, 'status', r.ai_status, 'severity', r.ai_severity,
             'rationale', r.ai_rationale
           ) ORDER BY r.created_at, r.id) AS ai_results,
           COALESCE(json_agg(r.note ORDER BY r.created_at, r.id) FILTER (WHERE r.note IS NOT NULL), '[]'::json) AS notes
      FROM entry_reports r
     WHERE r.status = 'open'
     GROUP BY r.entry_id
  )
  SELECT c.entry_id, c.reporter_count, c.ai_chat_report_count, c.first_reported_at, c.checked_rank, c.ai_results,
         c.notes, sc.messages AS ai_chat_messages, sc.shared_at AS ai_chat_shared_at,
         (SELECT json_agg(json_build_object('reason', x.reason, 'count', x.count) ORDER BY x.count DESC, x.reason)
            FROM (SELECT rr.reason, COUNT(*)::int AS count FROM entry_reports rr
                   WHERE rr.entry_id = c.entry_id AND rr.status = 'open' GROUP BY rr.reason) x) AS reasons,
         to_char(e.date, 'YYYY-MM-DD') AS entry_date, e.title, e.content, e.format, e.visibility, e.moderation_status,
         u.id AS writer_id, u.username, u.sharing_suspended_until, u.sharing_banned_at
    FROM cases c
    JOIN entries e ON e.id = c.entry_id
    JOIN users u ON u.id = e.user_id
    LEFT JOIN shared_ai_chats sc ON sc.entry_id = c.entry_id
   ORDER BY c.severity_rank DESC, c.reporter_count DESC, c.first_reported_at, c.entry_id
   LIMIT $1
`;

export interface OpenCaseRow {
  entry_id: number;
  reporter_count: number;
  ai_chat_report_count: number;
  first_reported_at: Date;
  checked_rank: number | null;
  ai_results: { reason: string; subject: string; status: string; severity: string | null; rationale: string | null }[];
  ai_chat_messages: { role: 'user' | 'assistant'; content: string }[] | null;
  ai_chat_shared_at: Date | null;
  notes: string[];
  reasons: { reason: string; count: number }[];
  entry_date: string;
  title: string | null;
  content: string;
  format: string;
  visibility: string;
  moderation_status: string;
  writer_id: number;
  username: string;
  sharing_suspended_until: Date | null;
  sharing_banned_at: Date | null;
}

/**
 * The requests to make an entry private whose deadline passed (`$1`, now), a batch at a time: each is settled, and an
 * entry still shared and shown is hidden, with an `auto_hide` row in the audit log for its writer. An entry made
 * private in time, deleted, or already hidden or removed is only settled. Rows another worker holds are skipped.
 */
export const HIDE_OVERDUE_SQL = `
  WITH due AS (
    SELECT a.id, a.entry_id, a.writer_id, a.reason
      FROM moderation_actions a
     WHERE a.action = 'request_private' AND a.settled_at IS NULL AND a.deadline <= $1
     ORDER BY a.deadline, a.id
     LIMIT $2
       FOR UPDATE SKIP LOCKED
  ),
  settled AS (
    UPDATE moderation_actions a SET settled_at = $1 FROM due WHERE a.id = due.id
    RETURNING due.entry_id, due.writer_id, due.reason
  ),
  hidden AS (
    UPDATE entries e SET moderation_status = 'hidden'
      FROM settled s
     WHERE e.id = s.entry_id AND e.visibility IN ('public', 'selected') AND e.moderation_status = 'visible'
    RETURNING e.id, s.writer_id, s.reason
  ),
  logged AS (
    INSERT INTO moderation_actions (admin_id, writer_id, entry_id, action, reason, created_at)
    SELECT NULL, h.writer_id, h.id, 'auto_hide', h.reason, $1 FROM hidden h
    RETURNING id
  )
  SELECT (SELECT COUNT(*) FROM settled)::int AS settled, (SELECT COUNT(*) FROM logged)::int AS hidden
`;
