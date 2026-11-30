import { AI_ACCESS_DISABLED_SETTING } from '@/modules/config/config.service';

/** Anything that runs a query: a data source, a repository or a query runner. */
interface DownloadQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/**
 * The writer's AI access, for their data download: since when an admin turned AI off for them (null while on), and
 * each time it was turned off or back on (`enabled`), as their notifications told them. Never which admin, nor the
 * admin's note (kept for admins, and it may name them), as for moderation.
 */
export async function collectAiAccessForDownload(runner: DownloadQueryRunner, userId: number) {
  const [[setting], changes] = (await Promise.all([
    runner.query(`SELECT value FROM settings WHERE user_id = $1 AND key = $2`, [userId, AI_ACCESS_DISABLED_SETTING]),
    runner.query(
      `SELECT action = 'ai_enable' AS enabled, created_at AS "changedAt"
         FROM admin_actions
        WHERE writer_id = $1 AND action IN ('ai_disable', 'ai_enable')
        ORDER BY created_at, id`,
      [userId],
    ),
  ])) as [{ value: string }[], { enabled: boolean; changedAt: Date }[]];
  return { disabledAt: setting?.value ?? null, changes };
}
