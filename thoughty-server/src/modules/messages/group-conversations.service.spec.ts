import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { GroupConversationsService } from './group-conversations.service';

const groupRow = (overrides: Record<string, unknown> = {}) => ({
  id: 12,
  is_group: true,
  group_name: 'Walkers',
  request_sent_by_me: null,
  writer_id: null,
  username: null,
  avatar_url: null,
  last_id: null,
  last_sender_id: null,
  last_sender_username: null,
  last_sender_avatar_url: null,
  last_body: null,
  last_created_at: null,
  last_shared_entry_ref: null,
  last_entry_id: null,
  last_entry_date: null,
  last_entry_index: null,
  last_entry_title: null,
  unread_count: 0,
  can_write: true,
  members: [{ id: '2', username: 'maya', avatarUrl: null }],
  member_count: 3,
  creator_id: 4,
  ...overrides,
});

const sentRow = { id: 40, conversation_id: 12, sender_id: 4, body: 'Hi', created_at: new Date() };

describe('GroupConversationsService', () => {
  const manager = { query: jest.fn() };
  const dataSource = {
    query: jest.fn(),
    transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)),
  };
  const conversations = {
    shareableEntry: jest.fn(),
    countUnread: jest.fn().mockResolvedValue({ unreadCount: 2 }),
  };
  const service = new GroupConversationsService(dataSource as never, conversations as never, appSettingsWith());
  const managerSql = () => manager.query.mock.calls.map(([sql]) => sql as string);

  beforeEach(() => {
    jest.clearAllMocks();
    manager.query.mockReset();
    dataSource.query.mockReset();
  });

  describe('create', () => {
    it('makes the group with its creator, members and first message, and answers it', async () => {
      dataSource.query
        .mockResolvedValueOnce([{ id: 2 }, { id: 5 }])
        .mockResolvedValueOnce([groupRow()]);
      manager.query
        .mockResolvedValueOnce([{ id: 12 }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([sentRow])
        .mockResolvedValue([]);

      const group = await service.create(4, { memberIds: [2, 5], name: 'Walkers', body: 'Hi' });

      expect(dataSource.query.mock.calls[0][1]).toEqual([4, [2, 5]]);
      expect(manager.query.mock.calls[0]).toEqual([
        expect.stringContaining('VALUES (true, $1)'),
        ['Walkers'],
      ]);
      expect(managerSql()[1]).toContain('member = $2');
      expect(manager.query.mock.calls[1][1]).toEqual([12, 4, [4, 2, 5]]);
      expect(manager.query.mock.calls[2][1]).toEqual([12, 4, 'Hi', null]);
      expect(conversations.shareableEntry).not.toHaveBeenCalled();
      expect(group).toEqual(
        expect.objectContaining({
          id: 12,
          writer: null,
          canWrite: true,
          group: {
            name: 'Walkers',
            creatorId: 4,
            isCreator: true,
            canAddMembers: true,
            members: [{ id: 2, username: 'maya', avatarUrl: null }],
          },
        }),
      );
    });

    it('shares an entry of the creator in the first message, and stores no name when none is given', async () => {
      dataSource.query
        .mockResolvedValueOnce([{ id: 2 }, { id: 5 }])
        .mockResolvedValueOnce([groupRow({ group_name: null })]);
      conversations.shareableEntry.mockResolvedValueOnce({ id: 42 });
      manager.query
        .mockResolvedValueOnce([{ id: 12 }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([sentRow])
        .mockResolvedValue([]);

      await service.create(4, { memberIds: [2, 5], body: 'Look', entryId: 42 });

      expect(conversations.shareableEntry).toHaveBeenCalledWith(4, 42, [2, 5]);
      expect(manager.query.mock.calls[0][1]).toEqual([null]);
      expect(manager.query.mock.calls[2][1]).toEqual([12, 4, 'Look', 42]);
    });

    it('refuses the creator among the members, and answers as missing a writer they may not add', async () => {
      await expect(service.create(4, { memberIds: [2, 4], body: 'Hi' })).rejects.toMatchObject({
        response: { code: 'SOCIAL_CANNOT_MESSAGE_SELF' },
      });
      dataSource.query.mockResolvedValueOnce([{ id: 2 }]);
      await expect(service.create(4, { memberIds: [2, 5], body: 'Hi' })).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });
  });

  describe('addMember', () => {
    it('adds a writer the creator may write to, who starts after the messages already sent', async () => {
      dataSource.query
        .mockResolvedValueOnce([groupRow()])
        .mockResolvedValueOnce([{ allowed: true }])
        .mockResolvedValueOnce([groupRow({ member_count: 4 })]);
      manager.query
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ count: 3 }])
        .mockResolvedValueOnce([]);

      await service.addMember(4, 12, 6);

      expect(dataSource.query.mock.calls[1][1]).toEqual([4, 6]);
      expect(managerSql()[0]).toContain('FOR UPDATE');
      expect(managerSql()[3]).toContain('SELECT $1, $2, newest, newest');
      expect(manager.query.mock.calls[3][1]).toEqual([12, 6]);
    });

    it('changes nothing for a writer already in the group', async () => {
      dataSource.query
        .mockResolvedValueOnce([groupRow()])
        .mockResolvedValueOnce([{ allowed: true }])
        .mockResolvedValueOnce([groupRow()]);
      manager.query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ '?column?': 1 }]);

      await service.addMember(4, 12, 2);

      expect(manager.query).toHaveBeenCalledTimes(2);
    });

    it('refuses a 21st writer at the default limit', async () => {
      dataSource.query
        .mockResolvedValueOnce([groupRow()])
        .mockResolvedValueOnce([{ allowed: true }]);
      manager.query
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ count: 20 }]);

      await expect(service.addMember(4, 12, 6)).rejects.toBeInstanceOf(ConflictException);
    });

    it('refuses another member, a one-to-one conversation, the creator and a writer they may not add', async () => {
      dataSource.query.mockResolvedValueOnce([groupRow({ creator_id: 2 })]);
      await expect(service.addMember(4, 12, 6)).rejects.toBeInstanceOf(ForbiddenException);
      dataSource.query.mockResolvedValueOnce([groupRow({ creator_id: null })]);
      await expect(service.addMember(4, 12, 6)).rejects.toMatchObject({
        response: { code: 'GROUP_CREATOR_ONLY' },
      });
      dataSource.query.mockResolvedValueOnce([
        groupRow({ is_group: false, writer_id: 2, username: 'maya', members: null }),
      ]);
      await expect(service.addMember(4, 12, 6)).rejects.toMatchObject({
        response: { code: 'CONVERSATION_NOT_GROUP' },
      });
      dataSource.query.mockResolvedValueOnce([groupRow()]);
      await expect(service.addMember(4, 12, 4)).rejects.toBeInstanceOf(BadRequestException);
      dataSource.query.mockResolvedValueOnce([groupRow()]).mockResolvedValueOnce([]);
      await expect(service.addMember(4, 12, 6)).rejects.toMatchObject({
        response: { code: 'USER_NOT_FOUND' },
      });
      dataSource.query.mockResolvedValueOnce([]);
      await expect(service.addMember(4, 13, 6)).rejects.toMatchObject({
        response: { code: 'CONVERSATION_NOT_FOUND' },
      });
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });
  });

  it('lets the creator rename the group or take its name away', async () => {
    dataSource.query
      .mockResolvedValueOnce([groupRow()])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([groupRow({ group_name: null })]);

    const group = await service.rename(4, 12, null);

    expect(dataSource.query.mock.calls[1]).toEqual([
      'UPDATE conversations SET name = $2 WHERE id = $1',
      [12, null],
    ]);
    // Every member's browser is told
    expect(dataSource.query.mock.calls[2][0]).toContain('pg_notify');
    expect(dataSource.query.mock.calls[2][1]).toEqual(['thoughty_realtime', 12, []]);
    expect(group.group?.name).toBeNull();
    expect(group.group?.canAddMembers).toBe(true);
  });

  describe('leave', () => {
    it('takes the reader out, purges what no member has, and answers what is left unread', async () => {
      dataSource.query.mockResolvedValueOnce([groupRow({ creator_id: 2 })]);
      manager.query
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ '?column?': 1 }])
        .mockResolvedValueOnce([]);

      await expect(service.leave(4, 12)).resolves.toEqual({ unreadCount: 2 });

      expect(managerSql()[1]).toContain('DELETE FROM message_deletions');
      expect(manager.query.mock.calls[2]).toEqual([
        'DELETE FROM conversation_members WHERE conversation_id = $1 AND user_id = $2',
        [12, 4],
      ]);
      expect(managerSql()[4]).toContain('DELETE FROM messages m');
      expect(conversations.countUnread).toHaveBeenCalledWith(4);
    });

    it('deletes the group once no one is left in it', async () => {
      dataSource.query.mockResolvedValueOnce([groupRow()]);
      manager.query.mockResolvedValue([]);

      await service.leave(4, 12);

      expect(manager.query.mock.calls.at(-2)).toEqual([
        'DELETE FROM conversations WHERE id = $1',
        [12],
      ]);
      // No member is left to tell, but the leaver's other browsers are
      expect(manager.query.mock.calls.at(-1)?.[1]).toEqual(['thoughty_realtime', 12, [4]]);
    });

    it('refuses to leave a one-to-one conversation', async () => {
      dataSource.query.mockResolvedValueOnce([
        groupRow({ is_group: false, writer_id: 2, username: 'maya', members: null }),
      ]);

      await expect(service.leave(4, 7)).rejects.toMatchObject({
        response: { code: 'CONVERSATION_NOT_GROUP' },
      });
    });
  });
});
