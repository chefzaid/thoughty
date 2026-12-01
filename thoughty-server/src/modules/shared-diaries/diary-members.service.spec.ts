import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { DiaryMembersService } from './diary-members.service';
import { DiaryInvitesService } from './diary-invites.service';

type Answer = (sql: string, parameters: unknown[]) => unknown;

/** A data source whose queries answer by the first rule whose text the SQL holds, `[]` otherwise. */
function dataSourceAnswering(rules: Array<[string, Answer]>) {
  const query = jest.fn(async (sql: string, parameters: unknown[] = []) => {
    const rule = rules.find(([text]) => sql.includes(text));
    return rule ? rule[1](sql, parameters) : [];
  });
  const manager = { query };
  return { query, manager, transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)) };
}

const writer = (id: number, username: string) => ({ id, username, avatarUrl: null });
const at = new Date('2026-12-01T09:30:00Z');

describe('DiaryMembersService', () => {
  it('lists a diary’s members for its owner, and for an active co-writer, and hides it from anyone else', async () => {
    const memberships: Record<number, unknown[]> = { 1: [{ role: 'owner', status: 'active', owner_id: 1 }], 2: [{ role: 'coWriter', status: 'active', owner_id: 1 }], 3: [{ role: 'coWriter', status: 'invited', owner_id: 1 }] };
    const dataSource = dataSourceAnswering([
      ['FROM diary_members m\n    JOIN diaries d', (_sql, [userId]) => memberships[userId as number] ?? []],
      ['SELECT 1 FROM diaries', (_sql, [, userId]) => (userId === 1 ? [{}] : [])],
      ['JOIN users mu', () => [
        { writer: writer(1, 'ana'), role: 'owner', status: 'active', created_at: at, joined_at: at },
        { writer: writer(2, 'ben'), role: 'coWriter', status: 'invited', created_at: at, joined_at: null },
      ]],
    ]);
    const service = new DiaryMembersService(dataSource as never, appSettingsWith());

    await expect(service.list(1, 7)).resolves.toEqual({
      isOwner: true,
      limit: 20,
      members: [
        { writer: writer(1, 'ana'), role: 'owner', status: 'active', invitedAt: at.toISOString(), joinedAt: at.toISOString() },
        { writer: writer(2, 'ben'), role: 'coWriter', status: 'invited', invitedAt: at.toISOString(), joinedAt: null },
      ],
    });
    await expect(service.list(2, 7)).resolves.toMatchObject({ isOwner: false });
    await expectApiError(service.list(3, 7), NotFoundException, 'DIARY_NOT_FOUND');
    await expectApiError(service.list(4, 7), NotFoundException, 'DIARY_NOT_FOUND');
  });

  it('invites a mutual follower, adding the owner as the first member, and tells the invitee’s bell', async () => {
    const dataSource = dataSourceAnswering([
      ['AS refused', () => [{ refused: false }]],
      ['AS allowed', () => [{ allowed: true }]],
      ['COUNT(*)::int AS count FROM diary_members', () => [{ count: 0 }]],
      ['SELECT 1 FROM diaries', () => [{}]],
    ]);
    const service = new DiaryMembersService(dataSource as never, appSettingsWith());

    await service.invite(1, 7, 2);

    const statements = dataSource.query.mock.calls.map(([sql]) => sql);
    expect(statements).toContainEqual(expect.stringContaining('FOR UPDATE'));
    const inserts = dataSource.query.mock.calls.filter(([sql]) => sql.includes('INSERT INTO diary_members'));
    expect(inserts[0]).toEqual([expect.stringContaining("'owner', 'active'"), [7, 1]]);
    expect(inserts[1]).toEqual([expect.stringContaining("'coWriter', 'invited'"), [7, 2, 1]]);
    expect(dataSource.query).toHaveBeenCalledWith(expect.stringContaining('pg_notify'), ['thoughty_realtime', [JSON.stringify({ type: 'activity', userId: 2 })]]);
  });

  it('refuses a diary that is not the owner’s or may not be shared, themselves, a writer they may not invite, one already in, and a full diary', async () => {
    let refused: unknown[] = [];
    let allowed = true;
    let existing: unknown[] = [];
    let count = 19;
    let membership: unknown[] = [];
    const dataSource = dataSourceAnswering([
      ['AS refused', () => refused],
      ['AS allowed', () => [{ allowed }]],
      ['FROM diary_members m\n    JOIN diaries d', (_sql, [userId]) => (userId === 2 ? existing : membership)],
      ['COUNT(*)::int AS count FROM diary_members', () => [{ count }]],
      ['SELECT 1 FROM diaries', () => [{}]],
    ]);
    const service = new DiaryMembersService(dataSource as never, appSettingsWith());

    await expectApiError(service.invite(1, 7, 2), NotFoundException, 'DIARY_NOT_FOUND');
    membership = [{ role: 'coWriter', status: 'active', owner_id: 5 }];
    await expectApiError(service.invite(1, 7, 2), ForbiddenException, 'SHARED_DIARY_OWNER_ONLY');
    membership = [];
    refused = [{ refused: true }];
    await expectApiError(service.invite(1, 7, 2), ConflictException, 'SHARED_DIARY_NOT_SHAREABLE');
    refused = [{ refused: false }];
    await expectApiError(service.invite(1, 7, 1), ConflictException, 'SHARED_DIARY_ALREADY_MEMBER');
    allowed = false;
    await expectApiError(service.invite(1, 7, 2), NotFoundException, 'USER_NOT_FOUND');
    allowed = true;
    existing = [{ role: 'coWriter', status: 'invited', owner_id: 1 }];
    await expectApiError(service.invite(1, 7, 2), ConflictException, 'SHARED_DIARY_ALREADY_MEMBER');
    existing = [];
    // The first invite adds the owner's row too; 19 writers in already leave room for one more
    count = 0;
    await expect(service.invite(1, 7, 2)).resolves.toBeDefined();
    count = 19;
    await expect(service.invite(1, 7, 2)).resolves.toBeDefined();
    count = 20;
    await expectApiError(service.invite(1, 7, 2), ConflictException, 'SHARED_DIARY_FULL');

    // An admin lowered the limit: a diary over it keeps its members and takes no new invite
    const lowered = new DiaryMembersService(dataSource as never, appSettingsWith({ limits: { sharedDiaryMembers: 5 } }));
    count = 4;
    await expect(lowered.invite(1, 7, 2)).resolves.toEqual(expect.objectContaining({ limit: 5 }));
    count = 12;
    await expectApiError(lowered.invite(1, 7, 2), ConflictException, 'SHARED_DIARY_FULL');
  });

  it('removes a member or cancels an invite for the owner only, handing what they wrote to the owner', async () => {
    let owns = true;
    let target: unknown[] = [{ role: 'coWriter', status: 'active', owner_id: 1 }];
    const dataSource = dataSourceAnswering([
      ['SELECT 1 FROM diaries', () => (owns ? [{}] : [])],
      ['FROM diary_members m\n    JOIN diaries d', (_sql, [userId]) => (userId === 2 ? target : [])],
      ['FOR UPDATE', () => [{ user_id: 1 }]],
      ['SELECT id, to_char', () => [{ id: 30, date: '2026-11-20' }]],
    ]);
    const service = new DiaryMembersService(dataSource as never, appSettingsWith());

    await service.remove(1, 7, 2);
    const statements = dataSource.query.mock.calls.map(([sql]) => sql);
    expect(statements).toContainEqual(expect.stringContaining('former_author_id = $3, by_former_member = true'));
    expect(dataSource.query).toHaveBeenCalledWith('DELETE FROM diary_members WHERE diary_id = $1 AND user_id = $2', [7, 2]);

    await expectApiError(service.remove(1, 7, 1), BadRequestException, 'VALIDATION_FAILED');
    target = [];
    await expectApiError(service.remove(1, 7, 2), NotFoundException, 'USER_NOT_FOUND');
    owns = false;
    await expectApiError(service.remove(3, 7, 2), NotFoundException, 'DIARY_NOT_FOUND');
  });

  it('lets a co-writer leave, never the owner, and lists the diaries shared with the reader', async () => {
    let membership: unknown[] = [{ role: 'coWriter', status: 'active', owner_id: 1 }];
    const shared = (id: number, template: string | null) => ({
      id, user_id: 1, name: 'Family', icon: '🏡', color: '#2A9D8F', ai_mode: 'on', default_template_id: template, created_at: at, joined_at: at,
      owner: writer(1, 'ana'), co_writer_count: '2',
    });
    const dataSource = dataSourceAnswering([
      ['co_writer_count', () => [shared(7, 'custom-1767225600000'), shared(8, 'builtin-gratitude')]],
      ['FROM diary_members m\n    JOIN diaries d', () => membership],
      ['FOR UPDATE', () => [{ user_id: 1 }]],
    ]);
    const service = new DiaryMembersService(dataSource as never, appSettingsWith());

    await expect(service.leave(2, 7)).resolves.toEqual({ success: true });
    membership = [{ role: 'owner', status: 'active', owner_id: 1 }];
    await expectApiError(service.leave(1, 7), BadRequestException, 'VALIDATION_FAILED');
    membership = [];
    await expectApiError(service.leave(3, 7), NotFoundException, 'DIARY_NOT_FOUND');

    // The owner's own template stays theirs; one of the app's, which every writer has, carries over
    await expect(service.sharedWithMe(2)).resolves.toEqual([7, 8].map((id) => ({
      id, userId: 1, name: 'Family', icon: '🏡', color: '#2A9D8F', visibility: 'private', isDefault: false, position: 0,
      goalType: null, goalTarget: null, defaultTemplateId: id === 8 ? 'builtin-gratitude' : null, isLocked: false, aiMode: 'on', createdAt: at,
      coWriterCount: 2, owner: writer(1, 'ana'), joinedAt: at.toISOString(),
    })));
  });
});

describe('DiaryInvitesService', () => {
  it('lists, accepts and declines the reader’s invites, and refuses one that is not waiting', async () => {
    let affected = 1;
    const dataSource = dataSourceAnswering([
      ["status = 'invited'\n   ORDER BY", () => [{ diary_id: 7, name: 'Family', icon: '🏡', color: null, created_at: at, owner: writer(1, 'ana') }]],
      ['UPDATE diary_members', () => [[], affected]],
      ['DELETE FROM diary_members', () => [[], affected]],
    ]);
    const members = { sharedWithMe: jest.fn().mockResolvedValue([{ id: 7, name: 'Family' }]) };
    const service = new DiaryInvitesService(dataSource as never, members as never);

    await expect(service.list(2)).resolves.toEqual({
      invites: [{ diary: { id: 7, name: 'Family', icon: '🏡', color: null }, owner: writer(1, 'ana'), invitedAt: at.toISOString() }],
    });
    await expect(service.accept(2, 7)).resolves.toEqual({ id: 7, name: 'Family' });
    await expect(service.decline(2, 7)).resolves.toEqual({ success: true });

    members.sharedWithMe.mockResolvedValueOnce([]);
    await expectApiError(service.accept(2, 7), NotFoundException, 'SHARED_DIARY_INVITE_NOT_FOUND');
    affected = 0;
    await expectApiError(service.accept(2, 7), NotFoundException, 'SHARED_DIARY_INVITE_NOT_FOUND');
    await expectApiError(service.decline(2, 7), NotFoundException, 'SHARED_DIARY_INVITE_NOT_FOUND');
  });
});
