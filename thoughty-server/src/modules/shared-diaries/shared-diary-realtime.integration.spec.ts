import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import type { DataSource } from 'typeorm';
import { activityFor, notifyRealtime } from '@/common/realtime/realtime-events';
import { Diary } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { startRealtimeOnPostgres, type RealtimeOnPostgres } from '@/modules/realtime/realtime-postgres.test-helpers';
import type { OpenedSocket } from '@/modules/realtime/realtime.test-helpers';
import { buildTimeCapsuleBed } from '@/modules/time-capsules/time-capsules.integration.test-helpers';
import { DiaryInvitesService } from './diary-invites.service';
import { DiaryMembersService } from './diary-members.service';

/**
 * Shared diaries in real time on PostgreSQL (ADR 0026, slice 2): the database announces every change of what a
 * shared diary's members see, and each replica tells its own sockets of the active members, by `NOTIFY` as a write on
 * another replica would. ana owns Family and shares it with ben and dee; cy is in no diary.
 */
describePostgres('Real-time shared diaries on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let realtime: RealtimeOnPostgres;
  let bed: ReturnType<typeof buildTimeCapsuleBed>;
  let members: DiaryMembersService;
  const ids = { ana: 0, ben: 0, cy: 0, dee: 0 };
  let family = 0;
  const opened: OpenedSocket[] = [];

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const socketOf = async (userId: number) => {
    const socket = await realtime.socketOf(userId);
    opened.push(socket);
    return socket;
  };
  const nextEvent = async (socket: OpenedSocket) => JSON.parse(await socket.next()) as unknown;
  const diaryChanged = () => ({ type: 'diary', diaryId: family });
  /**
   * A barrier after a write: the first marker proves PostgreSQL has delivered every earlier `NOTIFY` to
   * `dispatch`, `whenIdle()` waits for any async audience lookup those events started, and the second marker
   * proves no diary push was queued ahead of it.
   */
  const expectNothingBefore = async (socket: OpenedSocket, userId: number) => {
    await notifyRealtime(dataSource, activityFor(userId, 0));
    expect(await nextEvent(socket)).toEqual({ type: 'activity' });
    await realtime.gateway.whenIdle();
    await notifyRealtime(dataSource, activityFor(userId, 0));
    expect(await nextEvent(socket)).toEqual({ type: 'activity' });
  };
  const write = async (userId: number, text: string, extra: Record<string, unknown> = {}) =>
    (await bed.journal.create(userId, { text, tags: [], date: '2026-11-20', diaryId: family, ...extra })).entryId;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    bed = buildTimeCapsuleBed(dataSource);
    members = new DiaryMembersService(dataSource, appSettingsWith());
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      );
      await dataSource.getRepository(Diary).save({ userId: ids[name], name: 'Mine', isDefault: true, position: 0 });
    }
    await query(
      `INSERT INTO user_follows (follower_id, followed_id, status)
       VALUES ($1, $2, 'approved'), ($2, $1, 'approved'), ($1, $3, 'approved'), ($3, $1, 'approved')`,
      [ids.ana, ids.ben, ids.dee],
    );
    family = (await dataSource.getRepository(Diary).save({ userId: ids.ana, name: 'Family', position: 1 })).id;
    const invites = new DiaryInvitesService(dataSource, members);
    for (const coWriter of [ids.ben, ids.dee]) {
      await members.invite(ids.ana, family, coWriter);
      await invites.accept(coWriter, family);
    }
    realtime = await startRealtimeOnPostgres(database);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterEach(async () => {
    await Promise.all(
      opened.splice(0).map((socket) => {
        socket.socket.close();
        return socket.closed;
      }),
    );
    await realtime?.gateway.whenIdle();
  });

  afterAll(async () => {
    await realtime?.stop();
    await database?.drop();
    jest.restoreAllMocks();
  });

  it('tells every member, and no one else, which diary changed when an entry is written, edited and deleted', async () => {
    const ana = await socketOf(ids.ana);
    const ben = await socketOf(ids.ben);
    const cy = await socketOf(ids.cy);

    const entryId = await write(ids.ben, 'The kids flew a kite');
    // Only which diary: not who wrote, nor what
    expect(await nextEvent(ana)).toEqual(diaryChanged());
    expect(await nextEvent(ben)).toEqual(diaryChanged());

    await bed.journal.update(ids.ana, entryId, { text: 'The kids flew a red kite', tags: [], date: '2026-11-20', visibility: 'private' });
    expect(await nextEvent(ben)).toEqual(diaryChanged());
    await bed.journal.delete(ids.ana, entryId);
    expect(await nextEvent(ben)).toEqual(diaryChanged());
    expect(ana.messages).toHaveLength(3);

    // An entry of a diary shared with no one announces nothing
    await bed.journal.create(ids.cy, { text: 'Alone', tags: [], date: '2026-11-20' });
    await expectNothingBefore(cy, ids.cy);
    expect(ben.messages).toHaveLength(3);
  });

  it('tells the members when a file is added to or taken off an entry', async () => {
    const ben = await socketOf(ids.ben);
    const entryId = await write(ids.ana, 'Sunday lunch');
    expect(await nextEvent(ben)).toEqual(diaryChanged());

    const [{ id }] = await query(
      `INSERT INTO attachments (user_id, entry_id, original_filename, stored_filename, mimetype, size)
       VALUES ($1, $2, 'pie.png', 'pie-key.png', 'image/png', 10) RETURNING id`,
      [ids.ana, entryId],
    );
    expect(await nextEvent(ben)).toEqual(diaryChanged());
    await query('DELETE FROM attachments WHERE id = $1', [id]);
    expect(await nextEvent(ben)).toEqual(diaryChanged());
  });

  it('announces nothing of a sealed time capsule or a locked entry, which no other member sees', async () => {
    const ben = await socketOf(ids.ben);

    await write(ids.ana, 'For later', { seal: { opensOn: `${new Date().getFullYear() + 5}-01-01`, timeZone: 'UTC' } });
    const locked = await write(ids.ana, 'Mine alone');
    expect(await nextEvent(ben)).toEqual(diaryChanged());
    await query('UPDATE entries SET is_locked = true WHERE id = $1', [locked]);
    // Locking it takes it out of the others' view, which they are told; changes after that are not announced
    expect(await nextEvent(ben)).toEqual(diaryChanged());
    await query(`UPDATE entries SET content = 'Still mine alone' WHERE id = $1`, [locked]);
    await expectNothingBefore(ben, ids.ben);
  });

  it('does not tell a member who blocked the writer, and stops at once telling a removed member', async () => {
    const ben = await socketOf(ids.ben);
    const dee = await socketOf(ids.dee);
    await query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [ids.dee, ids.ben]);

    await write(ids.ben, 'Dee no longer reads me');
    expect(await nextEvent(ben)).toEqual(diaryChanged());
    await expectNothingBefore(dee, ids.dee);
    await query('DELETE FROM user_blocks WHERE blocker_id = $1', [ids.dee]);

    await members.remove(ids.ana, family, ids.dee);
    // Dee is told once that the diary changed for them (it leaves their journal), and nothing after
    expect(await nextEvent(dee)).toEqual(diaryChanged());
    expect(await nextEvent(ben)).toEqual(diaryChanged());
    await write(ids.ana, 'After Dee left');
    expect(await nextEvent(ben)).toEqual(diaryChanged());
    await expectNothingBefore(dee, ids.dee);
  });
});
