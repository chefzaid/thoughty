import {
  notifyConversationMembers,
  notifySessionsEnded,
  parseRealtimeEvent,
  REALTIME_CHANNEL,
} from './realtime-events';

describe('realtime events', () => {
  const runner = { query: jest.fn().mockResolvedValue([]) };

  beforeEach(() => runner.query.mockClear());

  it("tells a conversation's members, read in the same statement, and anyone else named", async () => {
    await notifyConversationMembers(runner, 7, [4]);

    const [sql, parameters] = runner.query.mock.calls[0];
    expect(sql).toContain('pg_notify($1');
    expect(sql).toContain('FROM conversation_members WHERE conversation_id = $2');
    expect(parameters).toEqual([REALTIME_CHANNEL, 7, [4]]);

    await notifyConversationMembers(runner, 8);
    expect(runner.query.mock.calls[1][1]).toEqual([REALTIME_CHANNEL, 8, []]);
  });

  it('says when the sessions ended, in the seconds an access token counts', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-29T10:00:00.900Z'));
    await notifySessionsEnded(runner, 4);
    jest.useRealTimers();

    expect(JSON.parse(runner.query.mock.calls[0][1][1] as string)).toEqual({
      type: 'sessions',
      userId: 4,
      at: Date.parse('2026-11-29T10:00:00Z') / 1000,
    });
  });

  it('reads only well-formed events from a notification', () => {
    expect(
      parseRealtimeEvent('{"type":"conversation","conversationId":7,"userIds":[1,"2",3]}'),
    ).toEqual({
      type: 'conversation',
      conversationId: 7,
      userIds: [1, 3],
    });
    expect(parseRealtimeEvent('{"type":"sessions","userId":4,"at":1790000000}')).toEqual({
      type: 'sessions',
      userId: 4,
      at: 1790000000,
    });
    for (const payload of [
      undefined,
      'not json',
      'null',
      '"text"',
      '{"type":"conversation","conversationId":0,"userIds":[]}',
      '{"type":"conversation","conversationId":7}',
      '{"type":"sessions","userId":4}',
      '{"type":"other"}',
    ]) {
      expect(parseRealtimeEvent(payload)).toBeNull();
    }
  });
});
