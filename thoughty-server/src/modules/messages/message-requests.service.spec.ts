import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { BadRequestException } from '@nestjs/common';
import { MessageRequestsService } from './message-requests.service';
import { REQUEST_RECEIVED, WRITE_TARGET_SQL } from './message-requests.sql';

const summaryRow = (overrides: Record<string, unknown> = {}) => ({
  id: 7,
  is_group: false,
  group_name: null,
  request_sent_by_me: false,
  writer_id: 2,
  username: 'maya',
  avatar_url: null,
  last_id: 30,
  last_sender_id: 2,
  last_sender_username: 'maya',
  last_sender_avatar_url: null,
  last_body: 'Hello',
  last_created_at: new Date('2026-11-28T08:30:00Z'),
  last_shared_entry_ref: null,
  last_entry_id: null,
  last_entry_date: null,
  last_entry_index: null,
  last_entry_title: null,
  unread_count: 0,
  can_write: false,
  members: null,
  member_count: null,
  creator_id: null,
  ...overrides,
});

const target = (overrides: Record<string, unknown> = {}) => ({
  mutual: false,
  takes_request: true,
  conversation_id: null,
  request_status: null,
  requested_by_id: null,
  ...overrides,
});

describe('MessageRequestsService', () => {
  const manager = { query: jest.fn() };
  const dataSource = {
    query: jest.fn(),
    transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)),
  };
  const conversations = {
    open: jest.fn(),
    send: jest.fn(),
    markRead: jest.fn(),
    shareableEntry: jest.fn(),
  };
  const service = new MessageRequestsService(dataSource as never, conversations as never, appSettingsWith());
  const code = (promise: Promise<unknown>) =>
    promise.then(
      () => 'allowed',
      (error: { response?: { code?: string } }) => error.response?.code,
    );

  beforeEach(() => jest.clearAllMocks());

  it('lists the requests waiting for the reader, the newest first', async () => {
    dataSource.query.mockResolvedValueOnce([summaryRow()]);

    const { conversations: listed } = await service.list(4);

    expect(dataSource.query.mock.calls[0][0]).toContain(REQUEST_RECEIVED);
    expect(dataSource.query.mock.calls[0][0]).toContain('ORDER BY lm.id DESC');
    expect(listed).toEqual([expect.objectContaining({ id: 7, request: { sentByMe: false }, canWrite: false })]);
  });

  it('reads and saves the switch, off without a row', async () => {
    dataSource.query.mockResolvedValueOnce([{ enabled: true }]).mockResolvedValueOnce([]);
    await expect(service.getSetting(4)).resolves.toEqual({ enabled: true });
    await expect(service.getSetting(4)).resolves.toEqual({ enabled: false });

    dataSource.query.mockResolvedValueOnce([]);
    await expect(service.setSetting(4, true)).resolves.toEqual({ enabled: true });
    expect(dataSource.query).toHaveBeenLastCalledWith(
      'UPDATE users SET message_requests_enabled = $2 WHERE id = $1',
      [4, true],
    );
  });

  describe('writeTo', () => {
    it('refuses the writer themselves, and answers anyone else it may not write to as missing', async () => {
      await expect(service.writeTo(4, 4, 'Hi')).rejects.toThrow(BadRequestException);
      dataSource.query.mockResolvedValueOnce([]);
      expect(await code(service.writeTo(4, 2, 'Hi'))).toBe('USER_NOT_FOUND');
      dataSource.query.mockResolvedValueOnce([target({ takes_request: false })]);
      expect(await code(service.writeTo(4, 2, 'Hi'))).toBe('USER_NOT_FOUND');
      expect(dataSource.query).toHaveBeenCalledWith(WRITE_TARGET_SQL, [4, 2]);
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it('makes a request with its first message, the lower id first, sharing a public entry', async () => {
      conversations.shareableEntry.mockResolvedValueOnce({ id: 42 });
      dataSource.query.mockResolvedValueOnce([target()]).mockResolvedValueOnce([summaryRow({ request_sent_by_me: true })]);
      manager.query
        .mockResolvedValueOnce([{ id: 7 }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ id: 30, created_at: new Date() }]);

      await expect(service.writeTo(4, 2, 'Hello', 42)).resolves.toEqual(
        expect.objectContaining({ id: 7, request: { sentByMe: true } }),
      );
      expect(manager.query.mock.calls[0][0]).toContain("VALUES ($1, $2, 'pending', $3)");
      expect(manager.query.mock.calls[0][1]).toEqual([2, 4, 4]);
      expect(manager.query.mock.calls[2][1]).toEqual([7, 4, 'Hello', 42]);
    });

    it('answers a request made at the same moment as waiting', async () => {
      dataSource.query.mockResolvedValueOnce([target()]);
      manager.query.mockResolvedValueOnce([]);
      expect(await code(service.writeTo(2, 4, 'Hello'))).toBe('MESSAGE_REQUEST_PENDING');
      expect(manager.query.mock.calls[0][1]).toEqual([2, 4, 2]);
    });

    it('opens the conversation of writers who follow each other and writes in it', async () => {
      conversations.open.mockResolvedValueOnce({ id: 9 });
      dataSource.query.mockResolvedValueOnce([target({ mutual: true, takes_request: false })]).mockResolvedValueOnce([
        summaryRow({ id: 9, request_sent_by_me: null, can_write: true }),
      ]);

      await expect(service.writeTo(4, 2, 'Hi')).resolves.toEqual(expect.objectContaining({ id: 9, request: null }));
      expect(conversations.open).toHaveBeenCalledWith(4, 2);
      expect(conversations.send).toHaveBeenCalledWith(4, 9, 'Hi', undefined);
    });

    it('refuses a second request, waiting or declined, and accepts one sent to the reader by writing back', async () => {
      for (const status of ['pending', 'declined']) {
        dataSource.query.mockResolvedValueOnce([target({ conversation_id: 7, request_status: status, requested_by_id: 4 })]);
        expect(await code(service.writeTo(4, 2, 'Again'))).toBe('MESSAGE_REQUEST_PENDING');
      }
      expect(conversations.send).not.toHaveBeenCalled();

      dataSource.query
        .mockResolvedValueOnce([target({ conversation_id: 7, request_status: 'pending', requested_by_id: 2 })])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([summaryRow({ request_sent_by_me: null, can_write: true })]);
      await service.writeTo(4, 2, 'Welcome');
      expect(dataSource.query.mock.calls.at(-3)?.[0]).toContain("SET request_status = 'accepted'");
      // Both writers' browsers are told the request became a conversation
      expect(dataSource.query.mock.calls.at(-2)?.[1]).toEqual(['thoughty_realtime', 7, []]);
      expect(conversations.send).toHaveBeenCalledWith(4, 7, 'Welcome', undefined);
    });

    it('writes in a conversation the two already have, an accepted request or an ordinary one', async () => {
      dataSource.query
        .mockResolvedValueOnce([target({ conversation_id: 7, request_status: 'accepted', requested_by_id: 2 })])
        .mockResolvedValueOnce([summaryRow({ request_sent_by_me: null, can_write: true })]);
      await service.writeTo(4, 2, 'Hi');
      expect(conversations.send).toHaveBeenCalledWith(4, 7, 'Hi', undefined);
      expect(dataSource.query).toHaveBeenCalledTimes(2);
    });
  });

  it('accepts a request sent to the reader, which they have then read', async () => {
    dataSource.query
      .mockResolvedValueOnce([summaryRow()])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([summaryRow({ request_sent_by_me: null, can_write: true })]);

    await expect(service.accept(4, 7)).resolves.toEqual(expect.objectContaining({ request: null, canWrite: true }));
    expect(dataSource.query.mock.calls[0][0]).toContain(REQUEST_RECEIVED);
    expect(dataSource.query.mock.calls[0][1]).toEqual([4, 7]);
    expect(conversations.markRead).toHaveBeenCalledWith(4, 7);
  });

  it('declines a request for the reader alone, and answers the requests left', async () => {
    dataSource.query.mockResolvedValueOnce([summaryRow()]).mockResolvedValueOnce([]);
    manager.query.mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce([{ newest: 30 }]);

    await expect(service.decline(4, 7)).resolves.toEqual({ conversations: [] });
    expect(manager.query.mock.calls[0][0]).toContain("SET request_status = 'declined'");
    expect(manager.query.mock.calls[1][0]).toContain('FOR UPDATE');
    expect(manager.query.mock.calls[3][0]).toContain('SET deleted_up_to_message_id');
    // The sender is not told: nothing is sent at all
    expect(manager.query.mock.calls.some(([sql]) => String(sql).includes('pg_notify'))).toBe(false);
  });

  it('answers anything but a request waiting for the reader as missing', async () => {
    dataSource.query.mockResolvedValue([]);
    expect(await code(service.accept(4, 7))).toBe('MESSAGE_REQUEST_NOT_FOUND');
    expect(await code(service.decline(4, 7))).toBe('MESSAGE_REQUEST_NOT_FOUND');
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });
});
