import { describeContract, registerWriter } from './contract-suite';
import { createEntry } from './contract-fixtures';
import { APP_LIMITS } from '../../src/common/app-settings/app-limits';

interface Summary {
  id: number;
  request: { sentByMe: boolean } | null;
  canWrite: boolean;
  unreadCount: number;
  lastMessage: { body: string } | null;
}

describeContract('message-requests', (context) => {
  const call: typeof context.client.call = (operation, options) =>
    context.client.call(operation, options);
  type Writer = typeof context.alice;
  const ids = (summaries: Summary[]) => summaries.map((summary) => summary.id);
  const requests = async (as: Writer) =>
    ((await call('GET /api/conversations/requests', { as, status: 200 })).body as { conversations: Summary[] })
      .conversations;
  const conversations = async (as: Writer) =>
    ((await call('GET /api/conversations', { as, status: 200 })).body as { conversations: Summary[] }).conversations;
  const unread = async (as: Writer) =>
    ((await call('GET /api/conversations/unread', { as, status: 200 })).body as { unreadCount: number }).unreadCount;
  const writeTo = (as: Writer, to: Writer, body: string, status: number, code?: string) =>
    call('POST /api/conversations/with/{userId}/messages', {
      as,
      params: { userId: to.id },
      json: { body },
      status,
      ...(code ? { code: code as never } : {}),
    });

  beforeAll(async () => {
    // Alice shares publicly, so bob can see her in the feed
    await createEntry(context, context.alice, { text: 'Alice out loud', visibility: 'public' });
  });

  it('keeps the switch off until alice turns it on, answering a request to her as to no writer', async () => {
    const { alice, bob } = context;
    const setting = await call('GET /api/conversations/requests/setting', { as: alice, status: 200 });
    expect(setting.body).toEqual({ enabled: false });
    await writeTo(bob, alice, 'Hello', 404, 'USER_NOT_FOUND');
    await writeTo(bob, { ...alice, id: 999_999 }, 'Hello', 404, 'USER_NOT_FOUND');
    await writeTo(bob, bob, 'Hello', 400, 'SOCIAL_CANNOT_MESSAGE_SELF');

    await call('PUT /api/conversations/requests/setting', {
      as: alice,
      json: { enabled: 'yes' },
      status: 400,
      code: 'VALIDATION_FAILED',
    });
    const saved = await call('PUT /api/conversations/requests/setting', {
      as: alice,
      json: { enabled: true },
      status: 200,
    });
    expect(saved.body).toEqual({ enabled: true });
    const download = await call('GET /api/config/download-data', {
      as: alice,
      status: 200,
      contentType: /^application\/json/,
    });
    expect((download.body as { user: { messageRequestsEnabled: boolean } }).user.messageRequestsEnabled).toBe(true);
  });

  it('sends one request, waiting in alice’s Requests without an unread count or a notification, until she accepts it', async () => {
    const { alice, bob } = context;
    const sent = (await writeTo(bob, alice, 'Your river walk moved me', 201)).body as Summary;
    expect(sent).toEqual(expect.objectContaining({ request: { sentByMe: true }, canWrite: false }));
    await writeTo(bob, alice, 'Hello?', 409, 'MESSAGE_REQUEST_PENDING');

    expect(ids(await requests(alice))).toEqual([sent.id]);
    expect(await conversations(alice)).toEqual([]);
    expect(await unread(alice)).toBe(0);
    const bell = await call('GET /api/notifications', { as: alice, status: 200 });
    expect((bell.body as { notifications: { type: string }[] }).notifications.map((n) => n.type)).not.toContain(
      'message',
    );
    await call('POST /api/conversations/{conversationId}/accept', {
      as: bob,
      params: { conversationId: sent.id },
      status: 404,
      code: 'MESSAGE_REQUEST_NOT_FOUND',
    });

    const accepted = await call('POST /api/conversations/{conversationId}/accept', {
      as: alice,
      params: { conversationId: sent.id },
      status: 200,
    });
    expect(accepted.body).toEqual(expect.objectContaining({ request: null, canWrite: true, unreadCount: 0 }));
    expect(ids(await conversations(alice))).toEqual([sent.id]);
    await call('POST /api/conversations/{conversationId}/messages', {
      as: bob,
      params: { conversationId: sent.id },
      json: { body: 'Thank you for accepting' },
      status: 201,
    });
    expect(await unread(alice)).toBe(1);
  });

  it('declines quietly: the sender still sees the request waiting and may not send another', async () => {
    const { alice } = context;
    const carol = await registerWriter(context.client, 'carol_message_requests');
    const sent = (await writeTo(carol, alice, 'Coffee?', 201)).body as Summary;

    const declined = await call('POST /api/conversations/{conversationId}/decline', {
      as: alice,
      params: { conversationId: sent.id },
      status: 200,
    });
    expect(declined.body).toEqual({ conversations: [] });
    await call('GET /api/conversations/{conversationId}', {
      as: alice,
      params: { conversationId: sent.id },
      status: 404,
      code: 'CONVERSATION_NOT_FOUND',
    });
    await call('POST /api/conversations/{conversationId}/decline', {
      as: alice,
      params: { conversationId: sent.id },
      status: 404,
      code: 'MESSAGE_REQUEST_NOT_FOUND',
    });
    const forCarol = await call('GET /api/conversations/{conversationId}', {
      as: carol,
      params: { conversationId: sent.id },
      status: 200,
    });
    expect((forCarol.body as { conversation: Summary }).conversation.request).toEqual({ sentByMe: true });
    await writeTo(carol, alice, 'Coffee??', 409, 'MESSAGE_REQUEST_PENDING');
  });

  it('limits message requests more strictly than messages', async () => {
    const { alice } = context;
    const dan = await registerWriter(context.client, 'dan_message_requests');
    await call('PUT /api/conversations/requests/setting', { as: alice, json: { enabled: false }, status: 200 });
    for (let sent = 0; sent < APP_LIMITS.messageRequestsPerHour.default; sent += 1) {
      await writeTo(dan, alice, 'Hello', 404, 'USER_NOT_FOUND');
    }
    await writeTo(dan, alice, 'Hello', 429, 'RATE_LIMITED');
  });
});
