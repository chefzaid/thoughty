/**
 * Granting and taking back the admin role, from the command line only (`scripts/set-admin.ts`): no API route ever
 * changes `users.is_admin`. The account is found by its address, whatever its case, and must not be deleted.
 */

/** Anything that runs a query: a data source or a query runner. */
interface AdminQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

export interface AdminCommand {
  email: string;
  grant: boolean;
}

/** The address to change and whether to grant (the default) or take back (`--revoke`); null for anything else. */
export function parseAdminCommand(argv: readonly string[]): AdminCommand | null {
  const revoke = argv.includes('--revoke');
  const rest = argv.filter((argument) => argument !== '--revoke');
  const email = rest[0]?.trim();
  if (rest.length !== 1 || !email?.includes('@')) return null;
  return { email, grant: !revoke };
}

/** Sets the flag on the live account with this address; the account changed, or null when there is none. */
export async function setAdmin(
  runner: AdminQueryRunner,
  { email, grant }: AdminCommand,
): Promise<{ id: number; username: string } | null> {
  // A CTE, so the answer is the rows themselves (TypeORM answers a bare UPDATE with its row count beside them)
  const [user] = (await runner.query(
    `WITH changed AS (
       UPDATE users SET is_admin = $2
        WHERE lower(email) = lower($1) AND deleted_at IS NULL
        RETURNING id, username
     )
     SELECT id, username FROM changed`,
    [email, grant],
  )) as { id: number; username: string }[];
  return user ? { id: Number(user.id), username: user.username } : null;
}
