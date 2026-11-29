import type { AddressInfo } from 'node:net';
import { describeContract, readRefreshCookie } from './contract-suite';
import type { ContractUser } from './contract-client';
import { createEntry } from './contract-fixtures';
import { open, refusal, type OpenedSocket } from '../../src/modules/realtime/realtime.test-helpers';

/**
 * The real-time socket on the whole API, as `main.ts` runs it: a real WebSocket on the API's own HTTP server,
 * authenticated with the access token sign-in answers, pushed to through PostgreSQL when a message is sent
 * over REST, and closed when the writer's other sessions are revoked.
 */
describeContract('realtime', (context) => {
  let baseUrl = '';
  const call: typeof context.client.call = (operation, options) =>
    context.client.call(operation, options);
  const socketOf = (user: ContractUser) => open(baseUrl, { token: user.accessToken });

  beforeAll(async () => {
    const { http } = context.api;
    await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
    const { alice, bob } = context;
    await createEntry(context, alice, { text: 'Alice out loud', visibility: 'public' });
    await createEntry(context, bob, { text: 'Bob out loud', visibility: 'public' });
    await call('PUT /api/follows/{userId}', { as: alice, params: { userId: bob.id }, status: 200 });
    await call('PUT /api/follows/{userId}', { as: bob, params: { userId: alice.id }, status: 200 });
  });

  it('refuses a socket without a valid access token or from another site', async () => {
    await expect(refusal(baseUrl, { token: null })).resolves.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    await expect(refusal(baseUrl, { token: 'not.a.token' })).resolves.toMatchObject({
      status: 401,
    });
    await expect(
      refusal(baseUrl, { token: context.bob.accessToken, origin: 'https://evil.example' }),
    ).resolves.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });

  it('pushes a message sent over REST to the other writer, who reads it over REST', async () => {
    const { alice, bob } = context;
    const socket: OpenedSocket = await socketOf(bob);
    expect(socket.protocol).toBe('thoughty.v1');
    const opened = (
      await call('PUT /api/conversations/with/{userId}', {
        as: alice,
        params: { userId: bob.id },
        status: 200,
      })
    ).body as { id: number };

    await call('POST /api/conversations/{conversationId}/messages', {
      as: alice,
      params: { conversationId: opened.id },
      json: { body: 'Are you there?' },
      status: 201,
    });

    expect(JSON.parse(await socket.next())).toEqual({
      type: 'conversation',
      conversationId: opened.id,
    });
    const thread = (
      await call('GET /api/conversations/{conversationId}', {
        as: bob,
        params: { conversationId: opened.id },
        status: 200,
      })
    ).body as { messages: { body: string }[] };
    expect(thread.messages.at(-1)?.body).toBe('Are you there?');
    socket.socket.close();
  });

  it('closes the sockets when the other sessions are revoked; the session still signed in comes back', async () => {
    const { bob } = context;
    const socket = await socketOf(bob);
    // Access tokens count in seconds: the revocation comes after the one the socket opened with
    await new Promise((resolve) => setTimeout(resolve, 1_100));

    await call('DELETE /api/auth/sessions', {
      as: bob,
      headers: { Cookie: bob.refreshCookie },
      status: 200,
    });

    expect(await socket.closed).toMatchObject({ code: 4003 });
    await expect(refusal(baseUrl, { token: bob.accessToken })).resolves.toMatchObject({
      status: 401,
    });
    const refreshed = await call('POST /api/auth/refresh', {
      headers: { Cookie: bob.refreshCookie },
      status: 200,
    });
    bob.refreshCookie = readRefreshCookie(refreshed.headers['set-cookie']);
    bob.accessToken = (refreshed.body as { accessToken: string }).accessToken;
    const again = await socketOf(bob);
    again.socket.close();
  });
});
