import { describe, expect, it, vi } from 'vitest';

import { createSharedAiChatService } from './sharedAiChatService';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('sharedAiChatService', () => {
  it('shares, updates and unshares the writer’s chat, and reads, likes and comments on a shared one', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(json({ ok: true })));
    const service = createSharedAiChatService(authFetch);

    await service.fetchState(4);
    await service.share(4);
    await service.unshare(4);
    await service.fetchChat(4);
    await service.setLike(4, true);
    await service.setLike(4, false);
    await expect(service.addComment(4, 'Same here')).resolves.toEqual({ data: { ok: true }, error: null });
    await service.deleteComment(4, 9);

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/ai/chat/4/share', undefined, undefined],
      ['/api/ai/chat/4/share', 'PUT', undefined],
      ['/api/ai/chat/4/share', 'DELETE', undefined],
      ['/api/entries/4/ai-chat', undefined, undefined],
      ['/api/entries/4/ai-chat/like', 'PUT', undefined],
      ['/api/entries/4/ai-chat/like', 'DELETE', undefined],
      ['/api/entries/4/ai-chat/comments', 'POST', JSON.stringify({ content: 'Same here' })],
      ['/api/entries/4/ai-chat/comments/9', 'DELETE', undefined],
    ]);
  });

  it('gives the API’s code, or a translation key when the request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const refused = createSharedAiChatService(vi.fn().mockResolvedValue(
      json({ statusCode: 400, message: 'x', error: 'Bad Request', code: 'AI_CHAT_ENTRY_PRIVATE' }, 400),
    ));
    await expect(refused.share(4)).resolves.toEqual({ data: null, error: 'apiError_AI_CHAT_ENTRY_PRIVATE' });

    const offline = createSharedAiChatService(vi.fn().mockRejectedValue(new Error('offline')));
    await expect(offline.fetchState(4)).resolves.toEqual({ data: null, error: 'aiChatShareLoadError' });
    await expect(offline.share(4)).resolves.toEqual({ data: null, error: 'aiChatShareError' });
    await expect(offline.unshare(4)).resolves.toEqual({ data: null, error: 'aiChatUnshareError' });
    await expect(offline.fetchChat(4)).resolves.toEqual({ data: null, error: 'aiChatSharedLoadError' });
    await expect(offline.addComment(4, 'x')).resolves.toEqual({ data: null, error: 'commentPostError' });
    await expect(offline.deleteComment(4, 1)).resolves.toEqual({ data: null, error: 'commentDeleteError' });
  });
});
