import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { Attachment, Diary, Entry } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { AttachmentsService } from '@/modules/attachments/attachments.service';
import { VideoPosterService } from '@/modules/attachments/video-poster.service';
import { DiaryInvitesService } from './diary-invites.service';
import { DiaryMembersService } from './diary-members.service';
import { sharedDiaryAccessOn } from './shared-diaries.test-helpers';

/** A picture as an upload hands it over, from memory. */
const picture = (name: string) =>
  ({ originalname: name, mimetype: 'image/png', size: 4, buffer: Buffer.from('png!') }) as Express.Multer.File;

/**
 * Pictures and recordings on another member's entry on PostgreSQL (ADR 0026, slice 2): every member adds and takes
 * off files on any entry of the shared diary, each file belonging to the entry's writer like its text. ana owns
 * Family, shared with ben; cy is in no diary.
 */
describePostgres('PostgreSQL files on another member’s entry', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  const ids = { ana: 0, ben: 0, cy: 0 };
  let family = 0;
  let anaEntry = 0;
  let lockedEntry = 0;

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const service = (flags = {}) => {
    const attachments = new AttachmentsService(
      dataSource.getRepository(Attachment),
      dataSource.getRepository(Entry),
      appSettingsWith(),
      featureFlagsWith(flags),
      sharedDiaryAccessOn(dataSource, flags),
    );
    jest.spyOn(attachments, 'putObject').mockResolvedValue(undefined);
    jest.spyOn(attachments, 'removeStoredFiles').mockResolvedValue([]);
    return attachments;
  };
  const ownerOf = async (attachmentId: number) =>
    ((await query('SELECT user_id, entry_id FROM attachments WHERE id = $1', [attachmentId])) as { user_id: number; entry_id: number }[])[0];

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      );
      await dataSource.getRepository(Diary).save({ userId: ids[name], name: 'Mine', isDefault: true, position: 0 });
    }
    await query(
      `INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved'), ($2, $1, 'approved')`,
      [ids.ana, ids.ben],
    );
    family = (await dataSource.getRepository(Diary).save({ userId: ids.ana, name: 'Family', position: 1 })).id;
    const members = new DiaryMembersService(dataSource, appSettingsWith());
    await members.invite(ids.ana, family, ids.ben);
    await new DiaryInvitesService(dataSource, members).accept(ids.ben, family);
    [{ id: anaEntry }, { id: lockedEntry }] = await query(
      `INSERT INTO entries (user_id, diary_id, date, content, is_locked)
       VALUES ($1, $2, '2026-11-20', 'Sunday lunch', false), ($1, $2, '2026-11-21', 'Mine alone', true) RETURNING id`,
      [ids.ana, family],
    );
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('adds a member’s picture to another member’s entry as that writer’s, and takes it off again', async () => {
    const attachments = service();

    const uploaded = await attachments.upload(ids.ben, picture('pie.png'), anaEntry);
    expect(await ownerOf(uploaded.id)).toEqual({ user_id: ids.ana, entry_id: anaEntry });

    // A file ben picked before saving joins the entry the same way
    const pending = await attachments.upload(ids.ben, picture('table.png'));
    expect(await ownerOf(pending.id)).toEqual({ user_id: ids.ben, entry_id: null });
    await attachments.linkToEntry(ids.ben, pending.id, anaEntry);
    expect(await ownerOf(pending.id)).toEqual({ user_id: ids.ana, entry_id: anaEntry });

    // ben may give it a poster frame and take it off; ana's own files stay hers to transcribe alone
    await expect(attachments.getWorkableAttachment(ids.ben, uploaded.id)).resolves.toMatchObject({ id: uploaded.id });
    await expectApiError(attachments.getOwnedAttachment(ids.ben, uploaded.id), NotFoundException, 'ATTACHMENT_NOT_FOUND');
    await expect(attachments.delete(ids.ben, uploaded.id)).resolves.toEqual({ success: true });
    await expect(attachments.delete(ids.ana, pending.id)).resolves.toEqual({ success: true });
    expect(await ownerOf(uploaded.id)).toBeUndefined();
  });

  it('refuses a writer outside the diary, a locked entry, and every member while shared diaries are off', async () => {
    const attachments = service();
    const [{ id: onLocked }] = (await query(
      `INSERT INTO attachments (user_id, entry_id, original_filename, stored_filename, mimetype, size)
       VALUES ($1, $2, 'secret.png', 'secret-key.png', 'image/png', 4) RETURNING id`,
      [ids.ana, lockedEntry],
    )) as { id: number }[];

    await expectApiError(attachments.upload(ids.cy, picture('x.png'), anaEntry), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(attachments.upload(ids.ben, picture('x.png'), lockedEntry), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(attachments.delete(ids.ben, onLocked), NotFoundException, 'ATTACHMENT_NOT_FOUND');
    await expectApiError(attachments.getWorkableAttachment(ids.ben, onLocked), NotFoundException, 'ATTACHMENT_NOT_FOUND');
    const posters = new VideoPosterService(attachments);
    await expectApiError(posters.setPoster(ids.cy, onLocked, picture('poster.jpg')), NotFoundException, 'ATTACHMENT_NOT_FOUND');

    const off = service({ sharedDiaries: false });
    await expectApiError(off.upload(ids.ben, picture('x.png'), anaEntry), NotFoundException, 'ENTRY_NOT_FOUND');
    const own = await attachments.upload(ids.ana, picture('mine.png'), anaEntry);
    await expectApiError(off.delete(ids.ben, own.id), NotFoundException, 'ATTACHMENT_NOT_FOUND');
    const pending = await off.upload(ids.ben, picture('later.png'));
    await expectApiError(off.linkToEntry(ids.ben, pending.id, anaEntry), NotFoundException, 'ENTRY_NOT_FOUND');
  });
});
