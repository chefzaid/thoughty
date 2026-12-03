import type { DataSource, QueryRunner } from 'typeorm';
import { AppSettingsCacheService, AppSettingsService, MaintenanceGuard } from '@/common/app-settings';
import { AppSetting, Setting } from '@/database/entities';
import { AppWideSettings1792022400000 } from '@/database/migrations/1792022400000-app-wide-settings';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { AppStatusService } from '@/modules/app-status/app-status.service';
import { AdminAppSettingsService } from './admin-app-settings.service';

describePostgres('Admin app settings on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let admin: AdminAppSettingsService;
  let replica: AppSettingsService;
  let otherReplica: AppSettingsService;
  let status: AppStatusService;
  const ids = { owner: 0, maya: 0 };
  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const settingsService = () => new AppSettingsService(new AppSettingsCacheService(dataSource.getRepository(AppSetting)));

  /** Runs `work` as `runPendingMigrations` does: in one transaction. */
  const inMigration = async (work: (queryRunner: QueryRunner) => Promise<void>): Promise<void> => {
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.startTransaction();
    try {
      await work(queryRunner);
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  };

  /** Writes one row of the admin log directly, as a hand-written statement would. */
  const insertAction = (columns: string[], values: unknown[]) =>
    query(
      `INSERT INTO admin_actions (admin_id, ${columns.join(', ')}) VALUES (${[ids.owner, ...values].map((_, index) => '$' + String(index + 1)).join(', ')})`,
      [ids.owner, ...values],
    );

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider, is_admin) VALUES ($1, $2, 'local', $3) RETURNING id`,
        [name, `${name}@example.com`, name === 'owner'],
      );
    }
    replica = settingsService();
    otherReplica = settingsService();
    admin = new AdminAppSettingsService(dataSource, replica);
    status = new AppStatusService(replica, dataSource.getRepository(Setting));
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    await database?.drop();
  });

  it('logs each change with the setting, its values before and after, and the optional note', async () => {
    await admin.setLimit(ids.owner, 'pushDevices', 3, 'Costs');
    await admin.setLimit(ids.owner, 'pushDevices', 3);
    await admin.resetLimit(ids.owner, 'pushDevices');
    await admin.setMaintenance(ids.owner, { readOnly: true, message: 'Back at ten' });
    await admin.setMaintenance(ids.owner, { readOnly: false });

    const logged = (await query(
      `SELECT action, setting, previous_value, value, note FROM admin_actions WHERE admin_id = $1 ORDER BY id`,
      [ids.owner],
    )) as { action: string; setting: string; previous_value: string | null; value: string | null; note: string | null }[];
    expect(logged.map(({ action, setting, note }) => [action, setting, note])).toEqual([
      ['limit_set', 'limit.pushDevices', 'Costs'],
      ['limit_reset', 'limit.pushDevices', null],
      ['maintenance_on', 'maintenance', null],
      ['maintenance_off', 'maintenance', null],
    ]);
    expect(logged[0]).toEqual(expect.objectContaining({ previous_value: null, value: '3' }));
    expect(logged[1]).toEqual(expect.objectContaining({ previous_value: '3', value: null }));
    expect(JSON.parse(logged[2].value ?? '{}')).toEqual(expect.objectContaining({ message: 'Back at ten' }));
    await expect(query(`SELECT count(*)::int AS count FROM app_settings`)).resolves.toEqual([{ count: 0 }]);
  });

  it('keeps each kind of change to its own fields', async () => {
    // A setting's change names its setting, a note optional; an AI access change still needs a note, a model change none
    await expect(insertAction(['action'], ['limit_set'])).rejects.toThrow(/chk_admin_actions_setting/);
    await expect(insertAction(['action', 'setting', 'task'], ['ai_model_set', 'limit.x', 'chat'])).rejects.toThrow(/chk_admin_actions/);
    await expect(insertAction(['action', 'writer_id'], ['ai_disable', ids.maya])).rejects.toThrow(/chk_admin_actions_note/);
    await expect(insertAction(['action', 'task', 'model', 'note'], ['ai_model_set', 'chat', 'a/b', 'why'])).rejects.toThrow(
      /chk_admin_actions_note/,
    );
    await expect(insertAction(['action', 'setting'], ['banner_hide', 'announcement'])).rejects.toThrow(/chk_admin_actions_action/);
    await expect(insertAction(['action', 'setting'], ['banner_unpublish', 'announcement'])).resolves.toBeDefined();
  });

  it('applies a change at once on the replica the admin used, and on another within the cache time', async () => {
    let now = Date.now();
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    await expect(otherReplica.isReadOnly()).resolves.toBe(false);

    await admin.setMaintenance(ids.owner, { readOnly: true, message: null });
    await expect(replica.isReadOnly()).resolves.toBe(true);
    await expect(otherReplica.isReadOnly()).resolves.toBe(false);
    now += 30_000;
    await expect(otherReplica.isReadOnly()).resolves.toBe(true);
    const write = {
      getType: () => 'http',
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ method: 'POST' }) }),
    };
    await expect(new MaintenanceGuard({ getAllAndOverride: () => undefined } as never, otherReplica).canActivate(write as never)).rejects.toMatchObject({
      status: 503,
    });

    await admin.setMaintenance(ids.owner, { readOnly: false });
  });

  it('keeps a writer’s dismissal until a new announcement is published', async () => {
    await admin.publishAnnouncement(ids.owner, { en: 'Hello', fr: '' });
    const first = (await status.status(ids.maya)).announcement;
    expect(first).not.toBeNull();
    await status.dismiss(ids.maya, first?.id ?? '');
    await expect(status.status(ids.maya)).resolves.toEqual(expect.objectContaining({ announcement: expect.objectContaining({ dismissed: true }) }));

    await admin.publishAnnouncement(ids.owner, { en: 'Hello again', fr: 'Rebonjour', es: 'Hola de nuevo', severity: 'warning' });
    await expect(status.status(ids.maya)).resolves.toEqual(
      expect.objectContaining({ announcement: expect.objectContaining({ en: 'Hello again', es: 'Hola de nuevo', dismissed: false }) }),
    );
    await expect(query(`SELECT value FROM settings WHERE user_id = $1 AND key = 'announcementDismissedId'`, [ids.maya])).resolves.toEqual([
      { value: first?.id },
    ]);
  });

  it('rolls back to the earlier log, forgetting the new settings, and applies again', async () => {
    await admin.setLimit(ids.owner, 'groupMembers', 5);
    const migration = new AppWideSettings1792022400000();
    await inMigration((queryRunner) => migration.down(queryRunner));
    await expect(query(`SELECT key FROM app_settings`)).resolves.toEqual([]);
    await expect(query(`SELECT count(*)::int AS count FROM admin_actions WHERE action = 'limit_set'`)).resolves.toEqual([{ count: 0 }]);
    await expect(insertAction(['action', 'writer_id'], ['ai_disable', ids.maya])).rejects.toThrow(/chk_admin_actions_note/);

    await inMigration((queryRunner) => migration.up(queryRunner));
    await admin.setLimit(ids.owner, 'groupMembers', 5);
    await expect(replica.limit('groupMembers')).resolves.toBe(5);
  });
});
