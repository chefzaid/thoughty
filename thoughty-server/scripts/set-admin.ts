#!/usr/bin/env ts-node
import dataSource from '../src/database/data-source';
import { parseAdminCommand, setAdmin } from '../src/modules/moderation/admin-role';

/**
 * `npm run admin:grant -- owner@example.com` makes an account an admin (it may open the moderation queue);
 * `npm run admin:revoke -- owner@example.com` takes it back. In production: `node dist/scripts/set-admin.js <email>`
 * (add `--revoke` to take it back). See docs/operations.md.
 */
async function main(): Promise<void> {
  const command = parseAdminCommand(process.argv.slice(2));
  if (!command) {
    console.error('Usage: set-admin <email> [--revoke]');
    process.exitCode = 2;
    return;
  }
  try {
    await dataSource.initialize();
    const user = await setAdmin(dataSource, command);
    if (!user) {
      console.error(`No live account has the address ${command.email}`);
      process.exitCode = 1;
      return;
    }
    console.log(`${user.username} (#${user.id}) ${command.grant ? 'is now an admin' : 'is no longer an admin'}`);
  } catch (error) {
    console.error(`Could not change the admin role: ${(error as Error).message}`);
    process.exitCode = 1;
  } finally {
    if (dataSource.isInitialized) await dataSource.destroy();
  }
}

void main();
