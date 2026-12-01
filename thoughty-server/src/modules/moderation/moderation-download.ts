import type { SharingQueryRunner } from '@/common/entry-audience';

/**
 * What moderation holds about the writer, for their data download: whether they may share now, the reports about
 * their own entries or the AI chats shared under them (`subject`) and every decision about them (a lift of a
 * suspension or a ban included), and the reports they sent themselves. Never who reported their entries (nor those readers' notes, which may say who they are), nor which
 * admin decided, nor an admin's note on a lift (kept for admins, and it may name them).
 */
export async function collectModerationForDownload(runner: SharingQueryRunner, userId: number) {
  const [[restriction], reportsAboutMyEntries, decisions, reportsSent] = (await Promise.all([
    runner.query(`SELECT sharing_suspended_until AS "until", sharing_banned_at AS "bannedAt" FROM users WHERE id = $1`, [
      userId,
    ]),
    runner.query(
      `SELECT r.entry_id AS "entryId", r.subject, r.reason, r.status, r.ai_status AS "aiStatus", r.ai_severity AS "aiSeverity",
              r.ai_rationale AS "aiRationale", r.created_at AS "reportedAt", r.resolved_at AS "resolvedAt"
         FROM entry_reports r JOIN entries e ON e.id = r.entry_id
        WHERE e.user_id = $1
        ORDER BY r.created_at, r.id`,
      [userId],
    ),
    runner.query(
      `SELECT action, entry_id AS "entryId", reason, deadline, until, settled_at AS "settledAt", created_at AS "decidedAt"
         FROM moderation_actions
        WHERE writer_id = $1
        ORDER BY created_at, id`,
      [userId],
    ),
    runner.query(
      `SELECT entry_id AS "entryId", subject, reason, note, created_at AS "reportedAt"
         FROM entry_reports
        WHERE reporter_id = $1
        ORDER BY created_at, id`,
      [userId],
    ),
  ])) as [{ until: Date | null; bannedAt: Date | null }[], unknown[], unknown[], unknown[]];
  return {
    sharingSuspendedUntil: restriction?.until ?? null,
    sharingBannedAt: restriction?.bannedAt ?? null,
    reportsAboutMyEntries,
    decisions,
    reportsSent,
  };
}
