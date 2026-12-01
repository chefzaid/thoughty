import { describeContract, registerWriter } from './contract-suite';
import { createEntry } from './contract-fixtures';
import type { ContractUser } from './contract-client';

interface ShareState {
  entryId: number;
  sharedAt: string | null;
  messageCount: number;
  upToDate: boolean;
  entryShared: boolean;
}

interface SharedChat {
  messages: { role: string; content: string }[];
  author: { id: number };
  likeCount: number;
  liked: boolean;
  comments: { id: number; content: string; canDelete: boolean }[];
  commentTotal: number;
  canComment: boolean;
}

describeContract('shared-ai-chats', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  let carol: ContractUser;
  let entryId = 0;
  let privateId = 0;

  const saveChat = (userId: number, id: number, messages: { role: string; content: string }[]) =>
    context.api.dataSource.query(
      `INSERT INTO ai_chat_histories (user_id, entry_id, messages) VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (user_id, entry_id) DO UPDATE SET messages = EXCLUDED.messages`,
      [userId, id, JSON.stringify(messages)],
    );
  const read = async (as: ContractUser) =>
    (await call('GET /api/entries/{entryId}/ai-chat', { as, params: { entryId }, status: 200 })).body as SharedChat;

  beforeAll(async () => {
    carol = await registerWriter(context.client, 'carol_ai_chat');
    entryId = await createEntry(context, context.alice, { text: 'Why do I walk at night?', visibility: 'public' });
    privateId = await createEntry(context, context.alice, { text: 'Mine alone' });
    // The chat an entry has with the AI is kept by `POST /api/ai/chat`, which needs a provider the contract run has not
    await saveChat(context.alice.id, entryId, [
      { role: 'user', content: 'Why at night?' },
      { role: 'assistant', content: 'Maybe the quiet.' },
    ]);
    await saveChat(context.alice.id, privateId, [{ role: 'user', content: 'Secret' }]);
  });

  it('shares only the chat of a shared entry, as it is now, and says when the copy falls behind', async () => {
    const { alice, bob } = context;
    const state = (await call('GET /api/ai/chat/{entryId}/share', { as: alice, params: { entryId }, status: 200 })).body;
    expect(state).toEqual({ entryId, sharedAt: null, messageCount: 0, upToDate: false, entryShared: true });

    await call('PUT /api/ai/chat/{entryId}/share', { as: alice, params: { entryId: privateId }, status: 400, code: 'AI_CHAT_ENTRY_PRIVATE' });
    await call('PUT /api/ai/chat/{entryId}/share', { as: bob, params: { entryId }, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('GET /api/entries/{entryId}/ai-chat', { as: bob, params: { entryId }, status: 404, code: 'AI_CHAT_NOT_SHARED' });

    const shared = (await call('PUT /api/ai/chat/{entryId}/share', { as: alice, params: { entryId }, status: 200 })).body as ShareState;
    expect(shared).toEqual(expect.objectContaining({ messageCount: 2, upToDate: true, sharedAt: expect.any(String) }));

    await saveChat(alice.id, entryId, [
      { role: 'user', content: 'Why at night?' },
      { role: 'assistant', content: 'Maybe the quiet.' },
      { role: 'user', content: 'Later thought' },
    ]);
    const behind = (await call('GET /api/ai/chat/{entryId}/share', { as: alice, params: { entryId }, status: 200 })).body as ShareState;
    expect(behind).toEqual(expect.objectContaining({ messageCount: 2, upToDate: false }));
    // Readers see the copy, not what came after
    expect((await read(bob)).messages.map((message) => message.content)).toEqual(['Why at night?', 'Maybe the quiet.']);
    const feed = (await call('GET /api/entries/feed', { as: bob, query: { entry: String(entryId) }, status: 200 })).body as {
      entries: { id: number; aiChatShared: boolean }[];
    };
    expect(feed.entries).toEqual([expect.objectContaining({ id: entryId, aiChatShared: true })]);
  });

  it('lets readers like it, comment on it and report it, and tells the writer', async () => {
    const { alice, bob } = context;
    expect((await call('PUT /api/entries/{entryId}/ai-chat/like', { as: bob, params: { entryId }, status: 200 })).body).toEqual({
      liked: true,
      likeCount: 1,
    });
    await call('PUT /api/entries/{entryId}/ai-chat/like', {
      as: alice,
      params: { entryId },
      status: 400,
      code: 'SOCIAL_CANNOT_LIKE_OWN_AI_CHAT',
    });
    const comment = (
      await call('POST /api/entries/{entryId}/ai-chat/comments', { as: carol, params: { entryId }, json: { content: ' Same here ' }, status: 201 })
    ).body as { id: number; content: string };
    expect(comment.content).toBe('Same here');
    await call('POST /api/entries/{entryId}/ai-chat/comments', { as: carol, params: { entryId }, json: { content: '' }, status: 400, code: 'VALIDATION_FAILED' });

    const chat = await read(bob);
    expect(chat).toEqual(expect.objectContaining({ likeCount: 1, liked: true, commentTotal: 1, canComment: true }));
    expect(chat.comments).toEqual([expect.objectContaining({ id: comment.id, canDelete: false })]);

    const notifications = (await call('GET /api/notifications', { as: alice, status: 200 })).body as {
      notifications: { id: string; type: string }[];
    };
    expect(notifications.notifications.map((notification) => notification.id)).toEqual(
      expect.arrayContaining([`aiChatComment:${comment.id}`, `aiChatLike:${entryId}:${bob.id}`]),
    );

    expect(
      (await call('POST /api/entries/{entryId}/ai-chat/report', { as: bob, params: { entryId }, json: { reason: 'spam' }, status: 201 })).body,
    ).toEqual({ entryId, reason: 'spam', reportedAt: expect.any(String) });
    await call('POST /api/entries/{entryId}/ai-chat/report', { as: bob, params: { entryId }, json: { reason: 'spam' }, status: 409, code: 'REPORT_ALREADY_SENT' });
    await call('POST /api/entries/{entryId}/ai-chat/report', { as: alice, params: { entryId }, json: { reason: 'spam' }, status: 400, code: 'REPORT_OWN_ENTRY' });
    // Reporting the chat does not stand for reporting the entry
    await call('POST /api/entries/{entryId}/report', { as: bob, params: { entryId }, json: { reason: 'spam' }, status: 201 });

    await call('DELETE /api/entries/{entryId}/ai-chat/comments/{commentId}', {
      as: bob,
      params: { entryId, commentId: comment.id },
      status: 404,
      code: 'COMMENT_NOT_FOUND',
    });
    expect(
      (await call('DELETE /api/entries/{entryId}/ai-chat/comments/{commentId}', { as: alice, params: { entryId, commentId: comment.id }, status: 200 })).body,
    ).toEqual({ id: comment.id, deleted: true });
    expect((await call('DELETE /api/entries/{entryId}/ai-chat/like', { as: bob, params: { entryId }, status: 200 })).body).toEqual({
      liked: false,
      likeCount: 0,
    });
  });

  it('follows the entry’s audience at once, and unsharing takes its likes and comments with it', async () => {
    const { alice, bob } = context;
    await call('PUT /api/entries/{entryId}/ai-chat/like', { as: carol, params: { entryId }, status: 200 });
    await call('POST /api/entries/{entryId}/ai-chat/comments', { as: carol, params: { entryId }, json: { content: 'Kept?' }, status: 201 });

    await call('PATCH /api/entries/{id}/visibility', { as: alice, params: { id: entryId }, json: { visibility: 'private' }, status: 200 });
    await call('GET /api/entries/{entryId}/ai-chat', { as: bob, params: { entryId }, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('PUT /api/entries/{entryId}/ai-chat/like', { as: bob, params: { entryId }, status: 404, code: 'ENTRY_NOT_FOUND' });
    expect((await call('GET /api/ai/chat/{entryId}/share', { as: alice, params: { entryId }, status: 200 })).body).toEqual(
      expect.objectContaining({ entryShared: false, messageCount: 2 }),
    );
    await call('PATCH /api/entries/{id}/visibility', { as: alice, params: { id: entryId }, json: { visibility: 'public' }, status: 200 });
    expect((await read(bob)).likeCount).toBe(1);

    const unshared = (await call('DELETE /api/ai/chat/{entryId}/share', { as: alice, params: { entryId }, status: 200 })).body;
    expect(unshared).toEqual(expect.objectContaining({ sharedAt: null, messageCount: 0 }));
    await call('GET /api/entries/{entryId}/ai-chat', { as: bob, params: { entryId }, status: 404, code: 'AI_CHAT_NOT_SHARED' });

    await call('PUT /api/ai/chat/{entryId}/share', { as: alice, params: { entryId }, status: 200 });
    expect(await read(bob)).toEqual(expect.objectContaining({ likeCount: 0, commentTotal: 0, comments: [] }));
  });

  it('puts the writer’s own chats in their data download, private entries’ too, and none in a reader’s', async () => {
    const { alice, bob } = context;
    const download = async (as: ContractUser) =>
      (await call('GET /api/config/download-data', { as, status: 200, contentType: /^application\/json/ })).body as {
        aiChats: { entryId: number; messages: { role: string; content: string }[]; createdAt: string; updatedAt: string }[];
      };

    const { aiChats } = await download(alice);
    expect(aiChats.map((chat) => chat.entryId)).toEqual([entryId, privateId]);
    expect(aiChats[0]).toEqual({
      entryId,
      messages: [
        { role: 'user', content: 'Why at night?' },
        { role: 'assistant', content: 'Maybe the quiet.' },
        { role: 'user', content: 'Later thought' },
      ],
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(aiChats[1].messages).toEqual([{ role: 'user', content: 'Secret' }]);
    expect((await download(bob)).aiChats).toEqual([]);
  });
});
