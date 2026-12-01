import { pushServiceOrigin } from './push-endpoint';

/** Anything that runs a query: a data source, a repository or a query runner. */
interface DownloadQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/**
 * The writer's devices with the writing reminder on, for their data download: the push service each one is
 * reached through (its origin, not the endpoint), its browser and system, and when it was added. Never the
 * endpoint itself or the keys, which would let anyone holding the file post to the device.
 */
export async function collectPushDevicesForDownload(runner: DownloadQueryRunner, userId: number) {
  const rows = (await runner.query(
    `SELECT endpoint, browser, system, created_at AS "createdAt" FROM push_subscriptions WHERE user_id = $1 ORDER BY created_at, id`,
    [userId],
  )) as Array<{ endpoint: string; browser: string | null; system: string | null; createdAt: Date }>;
  return rows.map(({ endpoint, browser, system, createdAt }) => ({ pushService: pushServiceOrigin(endpoint), browser, system, createdAt }));
}
