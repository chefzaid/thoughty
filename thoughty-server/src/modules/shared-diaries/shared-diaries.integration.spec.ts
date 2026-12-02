import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { Diary, Entry, NotificationRead } from '@/database/entities';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { buildTimeCapsuleBed } from '@/modules/time-capsules/time-capsules.integration.test-helpers';
import { NotificationsService } from '@/modules/social/notifications.service';
import { DiaryMembersService } from './diary-members.service';
import { DiaryInvitesService } from './diary-invites.service';
import { leaveSharedDiariesOfDeletedAccount, partBlockedWriters } from './shared-diary-departure';
import { collectSharedDiariesForDownload } from './shared-diaries-download';
import { Setting, User } from '@/database/entities';
import { StatsService } from '@/modules/stats/stats.service';
import { IoService } from '@/modules/io/io.service';
import { AttachmentsService } from '@/modules/attachments/attachments.service';
import { Attachment } from '@/database/entities';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { timeCapsuleServiceOn } from '@/modules/time-capsules/time-capsules.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { sharedDiaryAccessOn } from './shared-diaries.test-helpers';
import { importDiaryLinksOn } from '@/modules/io/import-diary-links.test-helpers';

/**
 * Shared diaries end to end on PostgreSQL (ADR 0026): ana owns the Family diary and shares it with ben, who follows
 * her and whom she follows; cy follows neither and is in no diary.
 */
describePostgres('PostgreSQL shared diaries', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let bed: ReturnType<typeof buildTimeCapsuleBed>;
  let members: DiaryMembersService;
  let invites: DiaryInvitesService;
  let notifications: NotificationsService;
  let ana: number;
  let ben: number;
  let cy: number;
  let family: Diary;
  let anaJournal: Diary;
  let benJournal: Diary;

  const user = async (username: string): Promise<number> => {
    const [row] = (await dataSource.query(
      `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
      [username, `${username}@example.com`],
    )) as { id: number }[];
    return row.id;
  };
  const write = async (userId: number, text: string, diaryId: number, date = '2026-11-20') =>
    (await bed.journal.create(userId, { text, tags: [], date, diaryId })).entryId;
  const listed = async (userId: number, query: Record<string, unknown> = {}) =>
    (await bed.journal.getEntries(userId, { limit: 50, ...query })).entries;
  const share = async () => {
    await members.invite(ana, family.id, ben);
    await invites.accept(ben, family.id);
  };

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    bed = buildTimeCapsuleBed(dataSource);
    members = new DiaryMembersService(dataSource, appSettingsWith());
    invites = new DiaryInvitesService(dataSource, members);
    notifications = new NotificationsService(dataSource.getRepository(NotificationRead));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    [ana, ben, cy] = [await user('ana'), await user('ben'), await user('cy')];
    await dataSource.query(
      `INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved'), ($2, $1, 'approved')`,
      [ana, ben],
    );
    const diaries = dataSource.getRepository(Diary);
    anaJournal = await diaries.save({ userId: ana, name: 'Journal', isDefault: true, position: 0 });
    family = await diaries.save({ userId: ana, name: 'Family', position: 1 });
    benJournal = await diaries.save({ userId: ben, name: 'Mine', isDefault: true, position: 0 });
    await diaries.save({ userId: cy, name: 'Cy', isDefault: true, position: 0 });
  });

  it('invites only a mutual follower to a diary that may be shared, who is told and accepts or declines', async () => {
    await expectApiError(members.invite(ana, family.id, cy), NotFoundException, 'USER_NOT_FOUND');
    await expectApiError(members.invite(ana, anaJournal.id, ben), ConflictException, 'SHARED_DIARY_NOT_SHAREABLE');
    await expectApiError(members.invite(cy, family.id, ben), NotFoundException, 'DIARY_NOT_FOUND');

    const invited = await members.invite(ana, family.id, ben);
    expect(invited.members.map((member) => [member.writer.username, member.role, member.status])).toEqual([
      ['ana', 'owner', 'active'],
      ['ben', 'coWriter', 'invited'],
    ]);
    await expectApiError(members.invite(ana, family.id, ben), ConflictException, 'SHARED_DIARY_ALREADY_MEMBER');
    // An invited writer reads nothing of the diary yet
    await expectApiError(members.list(ben, family.id), NotFoundException, 'DIARY_NOT_FOUND');
    await expect(members.sharedWithMe(ben)).resolves.toEqual([]);

    const invitesInBell = async () => (await notifications.list(ben)).notifications.filter((item) => item.type === 'diaryInvite');
    expect(await invitesInBell()).toEqual([
      expect.objectContaining({ id: `diaryInvite:${family.id}`, type: 'diaryInvite', actor: expect.objectContaining({ username: 'ana' }), diary: { id: family.id, name: 'Family', icon: '📓' } }),
    ]);
    await expect(invites.list(ben)).resolves.toEqual({
      invites: [expect.objectContaining({ diary: expect.objectContaining({ id: family.id, name: 'Family' }), owner: expect.objectContaining({ username: 'ana' }) })],
    });

    await expect(invites.accept(ben, family.id)).resolves.toMatchObject({ id: family.id, owner: { username: 'ana' }, coWriterCount: 1, visibility: 'private' });
    await expectApiError(invites.accept(ben, family.id), NotFoundException, 'SHARED_DIARY_INVITE_NOT_FOUND');
    expect(await invitesInBell()).toEqual([]);
    expect((await bed.journal.getEntries(ben, { diaryId: family.id })).entries).toEqual([]);
    await expect(members.list(ben, family.id)).resolves.toMatchObject({ isOwner: false });
    await expectApiError(members.invite(ben, family.id, ana), ForbiddenException, 'SHARED_DIARY_OWNER_ONLY');
  });

  it('lets every member write, edit, delete and restore any entry, each keeping its writer, and the history its editors', async () => {
    await share();
    const anaEntry = await write(ana, 'Sunday lunch at grandma', family.id);
    const benEntry = await write(ben, 'The kids built a kite', family.id);
    await expectApiError(write(cy, 'Let me in', family.id), NotFoundException, 'DIARY_NOT_FOUND');

    for (const reader of [ana, ben]) {
      const shown = await listed(reader, { diaryId: family.id });
      expect(shown.map((entry) => [entry.id, entry.author?.username, entry.author?.you])).toEqual(
        expect.arrayContaining([
          [anaEntry, 'ana', reader === ana],
          [benEntry, 'ben', reader === ben],
        ]),
      );
    }
    // Shared entries show in the shared diary's view and in All diaries; another diary's list holds the writer's own
    expect((await listed(ana)).map((entry) => entry.id).sort()).toEqual([anaEntry, benEntry].sort());
    expect((await listed(ben)).map((entry) => entry.id).sort()).toEqual([anaEntry, benEntry].sort());
    expect(await listed(ben, { diaryId: benJournal.id })).toEqual([]);

    const edited = await bed.journal.update(ben, anaEntry, { text: 'Sunday lunch at grandma, with pie', tags: ['family'], date: '2026-11-20', visibility: 'private' });
    expect(edited.entry).toMatchObject({ user_id: ana, content: 'Sunday lunch at grandma, with pie' });
    const history = await bed.journal.getRevisions(ana, anaEntry);
    expect(history.map((revision) => [revision.content, revision.editor?.username])).toEqual([['Sunday lunch at grandma', 'ben']]);
    await expectApiError(
      bed.journal.update(ben, anaEntry, { text: 'Out', tags: [], date: '2026-11-20', visibility: 'public' }),
      ForbiddenException,
      'SHARED_DIARY_AUTHOR_ONLY',
    );
    await expectApiError(bed.journal.updateVisibility(ben, anaEntry, 'public'), ForbiddenException, 'SHARED_DIARY_AUTHOR_ONLY');
    await expect(bed.journal.toggleFavorite(ben, anaEntry, true)).resolves.toMatchObject({ entry: { is_favorite: true } });

    await bed.journal.delete(ben, anaEntry);
    expect((await bed.bin.list(ana)).entries.map((entry) => entry.id)).toEqual([anaEntry]);
    const benBin = await bed.bin.list(ben);
    expect(benBin.entries).toEqual([expect.objectContaining({ id: anaEntry, author: expect.objectContaining({ username: 'ana', you: false }) })]);
    await bed.bin.restore(ben, [anaEntry]);
    expect((await listed(ana, { diaryId: family.id })).map((entry) => entry.id).sort()).toEqual([anaEntry, benEntry].sort());
  });

  it('answers every entry route as missing to a writer who is not a member', async () => {
    await share();
    const anaEntry = await write(ana, 'Only for the family', family.id);
    const body = { text: 'Mine now', tags: [], date: '2026-11-20', visibility: 'private' as const };

    await expectApiError(bed.journal.update(cy, anaEntry, body), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.journal.delete(cy, anaEntry), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.journal.getRevisions(cy, anaEntry), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.journal.toggleFavorite(cy, anaEntry, true), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.journal.toggleArchived(cy, anaEntry, true), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.journal.updateVisibility(cy, anaEntry, 'public'), NotFoundException, 'ENTRY_NOT_FOUND');
    await expect(bed.journal.getEntryByDate(cy, { id: anaEntry })).resolves.toMatchObject({ found: false });
    expect(await listed(cy, { diaryId: family.id })).toEqual([]);
    await bed.journal.delete(ana, anaEntry);
    expect((await bed.bin.list(cy)).entries).toEqual([]);
    await expectApiError(bed.bin.restore(cy, [anaEntry]), NotFoundException, 'RECYCLE_BIN_ENTRIES_NOT_FOUND');
  });

  it('keeps another member’s sealed and locked entries, and its writer’s stats, to that writer', async () => {
    await share();
    await write(ben, 'The secret recipe for lemon tart', family.id);
    const locked = await write(ben, 'Locked away', family.id);
    await dataSource.getRepository(Entry).update({ id: locked }, { isLocked: true });

    expect((await listed(ana, { diaryId: family.id })).map((entry) => entry.content)).toEqual(['The secret recipe for lemon tart']);
    await expect(bed.journal.getEntryByDate(ana, { id: locked })).resolves.toMatchObject({ found: false });
    // Ana's word search finds ben's entry in the shared diary and in All diaries, and never his locked one
    expect(await listed(ana, { search: 'lemon', diaryId: anaJournal.id })).toEqual([]);
    for (const diaryId of [undefined, family.id]) {
      expect((await listed(ana, { search: 'lemon', diaryId })).map((entry) => entry.author?.username)).toEqual(['ben']);
    }
    expect(await listed(ana, { search: 'locked' })).toEqual([]);
    const [{ count }] = (await dataSource.query('SELECT COUNT(*)::int AS count FROM entries WHERE user_id = $1', [ana])) as { count: number }[];
    expect(count).toBe(0);
  });

  it('leaks nothing of another member into the writer’s stats and exports', async () => {
    await share();
    await write(ben, 'Ben was here with many many words', family.id);
    await write(ana, 'Ana alone', family.id);
    const elsewhere = { analyze: jest.fn().mockResolvedValue(null) } as never;
    const stats = new StatsService(
      dataSource.getRepository(Entry), elsewhere, elsewhere, elsewhere, elsewhere, elsewhere, elsewhere, elsewhere, elsewhere,
      sharedDiaryAccessOn(dataSource),
    );
    const io = new IoService(
      dataSource.getRepository(Entry), dataSource.getRepository(Setting), dataSource.getRepository(Diary), dataSource.getRepository(User),
      new EntryMentionsService(dataSource.getRepository(Entry)), timeCapsuleServiceOn(dataSource), { getFileBuffer: jest.fn() } as never,
      { getConfig: async () => ({}) } as never, featureFlagsWith(), sharedDiaryAccessOn(dataSource), importDiaryLinksOn(dataSource),
    );

    // A writer's stats of all their diaries count their own entries; a shared diary picked counts it whole (slice 4)
    await expect(stats.getStats(ana)).resolves.toMatchObject({ totalThoughts: 1 });
    await expect(stats.getStats(ben)).resolves.toMatchObject({ totalThoughts: 1 });
    for (const diaryId of [undefined, family.id]) {
      const file = await io.export(ana, diaryId, false, 'json');
      expect(String(file.content)).toContain('Ana alone');
      expect(String(file.content)).not.toContain('Ben was here');
    }
  });

  it('shows another member’s pictures to the diary’s members only, while shared diaries are on', async () => {
    await share();
    const benEntry = await write(ben, 'A picture', family.id);
    await dataSource.getRepository(Attachment).save({
      userId: ben, entryId: benEntry, originalFilename: 'kite.png', storedFilename: 'kite.png', mimetype: 'image/png', size: 3,
    });
    const files = (flags = {}) =>
      new AttachmentsService(dataSource.getRepository(Attachment), dataSource.getRepository(Entry), appSettingsWith(), featureFlagsWith(flags));

    await expect(files().findOwnedFile(ana, 'kite.png')).resolves.toMatchObject({ key: 'kite.png' });
    await expectApiError(files().findOwnedFile(cy, 'kite.png'), NotFoundException, 'ATTACHMENT_FILE_NOT_FOUND');
    await expectApiError(files({ sharedDiaries: false }).findOwnedFile(ana, 'kite.png'), NotFoundException, 'ATTACHMENT_FILE_NOT_FOUND');
  });

  it('gives each writer only their own entries back while shared diaries are off, losing nothing', async () => {
    await share();
    const benEntry = await write(ben, 'Still mine', family.id);
    const off = sharedDiaryAccessOn(dataSource, { sharedDiaries: false });

    await expect(off.isSharedWith(ana, family.id)).resolves.toBe(false);
    await expect(off.findMemberEntry(ana, benEntry)).resolves.toBeNull();
    await expect(off.canWriteIn(ben, family.id)).resolves.toBe(false);
    await expect(off.entryScope('e', ':userId')).resolves.toBe('e.user_id = :userId');
    await expect(sharedDiaryAccessOn(dataSource).findMemberEntry(ana, benEntry)).resolves.toMatchObject({ id: benEntry });
  });

  it('holds at most 20 writers, the owner and pending invites included', async () => {
    const others: number[] = [];
    for (let index = 0; index < 19; index++) others.push(await user(`writer${index}`));
    await dataSource.query(
      `INSERT INTO user_follows (follower_id, followed_id, status)
       SELECT $1, other, 'approved' FROM unnest($2::int[]) other UNION ALL SELECT other, $1, 'approved' FROM unnest($2::int[]) other`,
      [ana, others],
    );
    for (const other of others.slice(0, 18)) await members.invite(ana, family.id, other);
    await members.invite(ana, family.id, ben);
    expect((await members.list(ana, family.id)).members).toHaveLength(20);

    await expectApiError(members.invite(ana, family.id, others[18]), ConflictException, 'SHARED_DIARY_FULL');
  });

  it('hands a removed co-writer’s entries to the owner at once, private and still saying who wrote them', async () => {
    await share();
    const benEntry = await write(ben, 'Our trip, my way', family.id);
    await dataSource.getRepository(Entry).update({ id: benEntry }, { locationName: 'Lisbon', rereadOn: '2026-12-24' });

    const left = await members.remove(ana, family.id, ben);
    expect(left.members.map((member) => member.writer.username)).toEqual(['ana']);
    const handed = await dataSource.getRepository(Entry).findOneByOrFail({ id: benEntry });
    expect(handed).toMatchObject({ userId: ana, formerAuthorId: ben, byFormerMember: true, visibility: 'private', locationName: null, rereadOn: null });
    expect((await listed(ana)).map((entry) => [entry.id, entry.author])).toEqual([
      [benEntry, { id: ben, username: 'ben', avatarUrl: null, you: false, formerMember: true }],
    ]);
    // Ben reaches none of it any more
    expect(await listed(ben)).toEqual([]);
    expect(await listed(ben, { diaryId: family.id })).toEqual([]);
    await expectApiError(bed.journal.update(ben, benEntry, { text: 'Back', tags: [], date: '2026-11-20', visibility: 'private' }), NotFoundException, 'ENTRY_NOT_FOUND');
    await expect(members.sharedWithMe(ben)).resolves.toEqual([]);
  });

  it('lets a co-writer leave, and a block part the two writers both ways', async () => {
    await share();
    await members.leave(ben, family.id);
    await expect(members.sharedWithMe(ben)).resolves.toEqual([]);
    await expectApiError(members.leave(ana, family.id), BadRequestException, 'VALIDATION_FAILED');
    await expectApiError(members.leave(cy, family.id), NotFoundException, 'DIARY_NOT_FOUND');

    await share();
    await dataSource.transaction((manager) => partBlockedWriters(manager, ben, ana));
    await expect(members.sharedWithMe(ben)).resolves.toEqual([]);
    expect((await members.list(ana, family.id)).members.map((member) => member.role)).toEqual(['owner']);
  });

  it('gives co-writers their entries back when the owner deletes the diary or the account', async () => {
    await share();
    const benEntry = await write(ben, 'Kept by ben', family.id);
    await dataSource.transaction((manager) => leaveSharedDiariesOfDeletedAccount(manager, ana));

    expect(await dataSource.getRepository(Entry).findOneByOrFail({ id: benEntry })).toMatchObject({ userId: ben, diaryId: benJournal.id });
    await expect(members.sharedWithMe(ben)).resolves.toEqual([]);
  });

  it('lists the writer’s memberships in their data download', async () => {
    await share();

    await expect(collectSharedDiariesForDownload(dataSource, ana)).resolves.toEqual([
      expect.objectContaining({ diaryName: 'Family', owner: 'ana', role: 'owner', coWriters: [expect.objectContaining({ username: 'ben', status: 'active' })] }),
    ]);
    await expect(collectSharedDiariesForDownload(dataSource, ben)).resolves.toEqual([
      expect.objectContaining({ diaryName: 'Family', owner: 'ana', role: 'coWriter', status: 'active', coWriters: null }),
    ]);
  });
});
