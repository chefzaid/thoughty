import {
  activityFor,
  entryChanged,
  entryPublished,
  notifyConversationMembers,
  notifyRealtime,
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

  it('sends several events in one statement, and none without any', async () => {
    await notifyRealtime(runner, [entryChanged(8), ...activityFor(5, 7), entryPublished(7, [3, 4])]);

    const [sql, parameters] = runner.query.mock.calls[0];
    expect(sql).toBe('SELECT pg_notify($1, payload) FROM unnest($2::text[]) AS payload');
    expect(parameters).toEqual([
      REALTIME_CHANNEL,
      [
        '{"type":"entry","entryId":8}',
        '{"type":"activity","userId":5}',
        '{"type":"published","authorId":7,"entryIds":[3,4]}',
      ],
    ]);

    // A writer's own doing is not news to their bell
    await notifyRealtime(runner, activityFor(5, 5));
    expect(runner.query).toHaveBeenCalledTimes(1);
  });

  it('reads only well-formed events from a notification', () => {
    expect(parseRealtimeEvent('{"type":"activity","userId":5}')).toEqual(activityFor(5, 0)[0]);
    expect(parseRealtimeEvent('{"type":"entry","entryId":8}')).toEqual(entryChanged(8));
    expect(parseRealtimeEvent('{"type":"published","authorId":7,"entryIds":[3,"4",5],"extra":1}')).toEqual(
      entryPublished(7, [3, 5]),
    );
    // A published event names the entries it is about: one without them is not read
    expect(parseRealtimeEvent('{"type":"published","authorId":7}')).toBeNull();
    expect(
      parseRealtimeEvent('{"type":"conversation","conversationId":7,"userIds":[1,"2",3]}'),
    ).toEqual({
      type: 'conversation',
      conversationId: 7,
      userIds: [1, 3],
    });
    expect(parseRealtimeEvent('{"type":"diaryEntries","diaryId":7,"authorId":2,"extra":1}')).toEqual({
      type: 'diaryEntries',
      diaryId: 7,
      authorId: 2,
    });
    expect(parseRealtimeEvent('{"type":"diaryMembers","diaryId":7,"userId":3}')).toEqual({ type: 'diaryMembers', diaryId: 7, userId: 3 });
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
      '{"type":"activity","userId":-1}',
      '{"type":"entry","entryId":"8"}',
      '{"type":"published"}',
      '{"type":"diaryEntries","diaryId":7}',
      '{"type":"diaryMembers","diaryId":"7","userId":3}',
    ]) {
      expect(parseRealtimeEvent(payload)).toBeNull();
    }
  });
});
