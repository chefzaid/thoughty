import { AdminModerationService, MODERATION_QUEUE_LIMIT, planActions } from './admin-moderation.service';

describe('AdminModerationService', () => {
  const now = new Date('2026-11-29T10:00:00Z');
  const later = '2026-12-02T23:59:59.000Z';
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });

  describe('planActions', () => {
    it('dismisses with no action, and upholds with the actions chosen in a fixed order', () => {
      expect(planActions({ outcome: 'dismiss' }, now)).toEqual([{ action: 'dismiss' }]);
      expect(
        planActions({ outcome: 'uphold', ban: true, hide: 'removed', privateBy: later, suspendUntil: undefined }, now),
      ).toEqual([
        { action: 'request_private', deadline: new Date(later) },
        { action: 'remove_entry' },
        { action: 'ban' },
      ]);
      expect(planActions({ outcome: 'uphold', hide: 'hidden', suspendUntil: later, ban: false }, now)).toEqual([
        { action: 'hide_entry' },
        { action: 'suspend', until: new Date(later) },
      ]);
    });

    it('refuses an uphold without action, a dismissal with one, a suspension with a ban, and a past date', () => {
      expect(() => planActions({ outcome: 'uphold', ban: false }, now)).toThrow(
        expect.objectContaining({ response: expect.objectContaining({ code: 'MODERATION_ACTION_REQUIRED' }) }),
      );
      expect(() => planActions({ outcome: 'dismiss', ban: true }, now)).toThrow();
      expect(() => planActions({ outcome: 'uphold', ban: true, suspendUntil: later }, now)).toThrow(
        expect.objectContaining({ response: expect.objectContaining({ code: 'MODERATION_ACTION_REQUIRED' }) }),
      );
      expect(() => planActions({ outcome: 'uphold', suspendUntil: now.toISOString() }, now)).toThrow(
        expect.objectContaining({ response: expect.objectContaining({ code: 'MODERATION_DATE_IN_PAST' }) }),
      );
    });
  });

  it('lists the open cases with their severity, never who reported', async () => {
    const dataSource = {
      query: jest.fn().mockResolvedValue([
        {
          entry_id: '42', reporter_count: '2', first_reported_at: new Date('2026-11-28T09:00:00Z'), checked_rank: 3,
          ai_chat_report_count: '0', ai_chat_messages: null, ai_chat_shared_at: null,
          ai_results: [{ reason: 'hate', subject: 'entry', status: 'checked', severity: 'medium', rationale: 'Slurs.' }],
          notes: ['Look'],
          reasons: [{ reason: 'hate', count: '2' }], entry_date: '2026-11-27', title: null, content: 'Text',
          format: 'plain', visibility: 'public', moderation_status: 'visible', writer_id: '5', username: 'maya',
          sharing_suspended_until: new Date('2026-12-01T00:00:00Z'), sharing_banned_at: null,
        },
        {
          entry_id: 43, reporter_count: 1, first_reported_at: new Date('2026-11-28T10:00:00Z'), checked_rank: null,
          ai_chat_report_count: 1, ai_chat_shared_at: new Date('2026-11-28T08:00:00Z'),
          ai_chat_messages: [{ role: 'user', content: 'Buy?', extra: 'dropped' }],
          ai_results: [{ reason: 'spam', subject: 'ai_chat', status: 'pending', severity: null, rationale: null }], notes: [],
          reasons: [{ reason: 'spam', count: 1 }], entry_date: '2026-11-27', title: 'T', content: 'Buy',
          format: 'markdown', visibility: 'selected', moderation_status: 'visible', writer_id: 6, username: 'sam',
          sharing_suspended_until: null, sharing_banned_at: new Date('2026-11-01T00:00:00Z'),
        },
      ]),
    };
    const { cases } = await new AdminModerationService(dataSource as never).listOpen();

    expect(dataSource.query).toHaveBeenCalledWith(expect.stringContaining('ORDER BY c.severity_rank DESC'), [
      MODERATION_QUEUE_LIMIT,
    ]);
    expect(cases[0]).toEqual({
      entry: {
        id: 42, date: '2026-11-27', title: null, content: 'Text', format: 'plain', visibility: 'public',
        moderationStatus: 'visible',
        writer: { id: 5, username: 'maya', sharingSuspendedUntil: '2026-12-01T00:00:00.000Z', sharingBanned: false },
      },
      reasons: [{ reason: 'hate', count: 2 }],
      reporterCount: 2,
      severity: 'medium',
      aiResults: [{ reason: 'hate', subject: 'entry', status: 'checked', severity: 'medium', rationale: 'Slurs.' }],
      notes: ['Look'],
      firstReportedAt: '2026-11-28T09:00:00.000Z',
      aiChat: null,
    });
    expect(cases[1]).toEqual(expect.objectContaining({ severity: null }));
    // A report of the AI chat shared under the entry brings the chat as it is shared now
    expect(cases[1].aiChat).toEqual({
      reportCount: 1,
      messages: [{ role: 'user', content: 'Buy?' }],
      sharedAt: '2026-11-28T08:00:00.000Z',
    });
    expect(cases[1].aiResults[0].subject).toBe('ai_chat');
    expect(cases[1].entry.writer).toEqual(expect.objectContaining({ sharingSuspendedUntil: null, sharingBanned: true }));
  });

  describe('decide', () => {
    const manager = { query: jest.fn() };
    const dataSource = { transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)) };
    const service = new AdminModerationService(dataSource as never);
    const statements = () => manager.query.mock.calls.map(([sql, parameters]) => [String(sql).trim().split(/\s+/).slice(0, 2).join(' '), parameters]);

    beforeEach(() => {
      jest.clearAllMocks();
      jest.useFakeTimers({ now, doNotFake: ['nextTick', 'setImmediate'] });
      manager.query.mockImplementation(async (sql: string) =>
        sql.includes('FOR UPDATE OF r')
          ? [
              { id: 1, reason: 'spam', writer_id: 5 },
              { id: 2, reason: 'hate', writer_id: 5 },
              { id: 3, reason: 'hate', writer_id: 5 },
            ]
          : [],
      );
    });

    afterEach(() => jest.useRealTimers());

    it('upholds with the most given reason, applying and logging each action as the admin', async () => {
      await expect(
        service.decide(9, 42, { outcome: 'uphold', hide: 'hidden', suspendUntil: later }),
      ).resolves.toEqual({ entryId: 42, outcome: 'uphold', resolvedReports: 3, actions: ['hide_entry', 'suspend'] });

      expect(statements()).toEqual([
        ['SELECT r.id,', [42]],
        ['UPDATE entry_reports', [[1, 2, 3], 'upheld', now]],
        ['UPDATE entries', [42, 'hidden']],
        ['INSERT INTO', [9, 5, 42, 'hide_entry', 'hate', null, null, now]],
        ['UPDATE users', [5, new Date(later)]],
        ['INSERT INTO', [9, 5, 42, 'suspend', 'hate', null, new Date(later), now]],
      ]);
    });

    it('removes, asks for privacy, bans with the reason chosen, and dismisses without one', async () => {
      await service.decide(9, 42, { outcome: 'uphold', reason: 'violence', hide: 'removed', privateBy: later, ban: true });
      expect(statements().slice(2)).toEqual([
        ['INSERT INTO', [9, 5, 42, 'request_private', 'violence', new Date(later), null, now]],
        ['UPDATE entries', [42, 'removed']],
        ['INSERT INTO', [9, 5, 42, 'remove_entry', 'violence', null, null, now]],
        ['UPDATE users', [5, now]],
        ['INSERT INTO', [9, 5, 42, 'ban', 'violence', null, null, now]],
      ]);

      manager.query.mockClear();
      await service.decide(9, 42, { outcome: 'dismiss' });
      expect(statements().slice(1)).toEqual([
        ['UPDATE entry_reports', [[1, 2, 3], 'dismissed', now]],
        ['INSERT INTO', [9, 5, 42, 'dismiss', null, null, null, now]],
      ]);
    });

    it('removes the AI chat shared under the entry, alone or beside another action', async () => {
      await expect(service.decide(9, 42, { outcome: 'uphold', removeAiChat: true })).resolves.toEqual(
        expect.objectContaining({ actions: ['remove_ai_chat'] }),
      );
      expect(statements().slice(2)).toEqual([
        ['DELETE FROM', [42]],
        ['INSERT INTO', [9, 5, 42, 'remove_ai_chat', 'hate', null, null, now]],
      ]);
      expect(manager.query.mock.calls[2][0]).toContain('DELETE FROM shared_ai_chats WHERE entry_id = $1');
      expect(planActions({ outcome: 'uphold', hide: 'hidden', removeAiChat: true }, now)).toEqual([
        { action: 'hide_entry' },
        { action: 'remove_ai_chat' },
      ]);
      expect(() => planActions({ outcome: 'dismiss', removeAiChat: true }, now)).toThrow();
    });

    it('answers MODERATION_CASE_NOT_FOUND for an entry without open reports', async () => {
      manager.query.mockResolvedValue([]);

      await expect(service.decide(9, 42, { outcome: 'dismiss' })).rejects.toEqual(code('MODERATION_CASE_NOT_FOUND'));
      expect(manager.query).toHaveBeenCalledTimes(1);
    });
  });
});
