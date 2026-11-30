import { describeContract, registerWriter } from './contract-suite';
import type { ContractUser } from './contract-client';

interface TaskModel {
  task: string;
  model: string;
  source: string;
  environmentVariable: string | null;
  override: { model: string; updatedBy: string | null } | null;
}

describeContract('admin', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  let owner: ContractUser;

  beforeAll(async () => {
    owner = await registerWriter(context.client, 'owner_admin');
    // The owner grants the role from the command line (`npm run admin:grant`); no route can
    await context.api.dataSource.query('UPDATE users SET is_admin = true WHERE id = $1', [owner.id]);
  });

  it('refuses every Admin AI route to a writer who is not an admin', async () => {
    const { bob } = context;
    const refused = { as: bob, status: 403, code: 'ADMIN_ONLY' } as const;
    await call('GET /api/admin/ai/models', refused);
    await call('PUT /api/admin/ai/models/{task}', { ...refused, params: { task: 'chat' }, json: { model: 'a/b' } });
    await call('DELETE /api/admin/ai/models/{task}', { ...refused, params: { task: 'chat' } });
    await call('GET /api/admin/ai/usage', refused);
    await call('GET /api/admin/ai/access', refused);
    await call('GET /api/admin/ai/access/writer', { ...refused, query: { writer: 'bob' } });
    await call('PUT /api/admin/ai/access/{writerId}', { ...refused, params: { writerId: bob.id }, json: { enabled: false, note: 'Me' } });
  });

  it('sets and clears a task’s model, checking the id’s shape only', async () => {
    const listed = (await call('GET /api/admin/ai/models', { as: owner, status: 200 })).body as { tasks: TaskModel[]; cacheSeconds: number };
    expect(listed.cacheSeconds).toBe(30);
    expect(listed.tasks).toHaveLength(10);
    expect(listed.tasks.find((task) => task.task === 'transcription')).toEqual(
      expect.objectContaining({ model: 'openai/whisper-large-v3', override: null }),
    );

    const set = (task: string, model: string, status: number, code?: 'VALIDATION_FAILED') =>
      call('PUT /api/admin/ai/models/{task}', { as: owner, params: { task }, json: { model }, status, ...(code ? { code } : {}) });
    await set('chat', 'not a model', 400, 'VALIDATION_FAILED');
    await set('nothing', 'openai/gpt-4o', 400, 'VALIDATION_FAILED');
    const changed = (await set('chat', ' anthropic/claude-3.5-haiku ', 200)).body as TaskModel;
    expect(changed).toEqual(
      expect.objectContaining({ task: 'chat', model: 'anthropic/claude-3.5-haiku', source: 'override', override: expect.objectContaining({ updatedBy: 'owner_admin' }) }),
    );

    const cleared = (await call('DELETE /api/admin/ai/models/{task}', { as: owner, params: { task: 'chat' }, status: 200 })).body as TaskModel;
    expect(cleared).toEqual(expect.objectContaining({ override: null }));
    await call('DELETE /api/admin/ai/models/{task}', { as: owner, params: { task: 'chat' }, status: 409, code: 'ADMIN_AI_MODEL_NOT_OVERRIDDEN' });
    const logged = (await context.api.dataSource.query(`SELECT action, task, model FROM admin_actions WHERE admin_id = $1 ORDER BY id`, [owner.id])) as unknown[];
    expect(logged).toEqual([
      { action: 'ai_model_set', task: 'chat', model: 'anthropic/claude-3.5-haiku' },
      { action: 'ai_model_clear', task: 'chat', model: null },
    ]);
  });

  it('reports AI usage over 7, 30 or 90 days', async () => {
    const report = (await call('GET /api/admin/ai/usage', { as: owner, query: { days: '7' }, status: 200 })).body as { days: number; topWriters: unknown[] };
    expect(report).toEqual(expect.objectContaining({ days: 7, topWriters: [] }));
    await call('GET /api/admin/ai/usage', { as: owner, status: 200 });
    await call('GET /api/admin/ai/usage', { as: owner, query: { days: '14' }, status: 400, code: 'VALIDATION_FAILED' });
  });

  it('turns AI off for one writer, refusing their AI requests, and back on, telling them each time', async () => {
    const { alice, bob } = context;
    const tags = { content: 'A walk by the sea' };
    // No key on this server: AI is refused for want of one, until an admin's choice comes first
    await call('POST /api/ai/suggest-tags', { as: alice, json: tags, status: 400, code: 'AI_KEY_NOT_CONFIGURED' });

    const found = (await call('GET /api/admin/ai/access/writer', { as: owner, query: { writer: alice.username.toUpperCase() }, status: 200 })).body;
    expect(found).toEqual({ id: alice.id, username: alice.username, aiDisabledAt: null });
    await call('GET /api/admin/ai/access/writer', { as: owner, query: { writer: 'nobody_here' }, status: 404, code: 'ADMIN_WRITER_NOT_FOUND' });

    const setAccess = (writerId: number, json: Record<string, unknown>, status: number, code?: 'VALIDATION_FAILED' | 'ADMIN_WRITER_NOT_FOUND' | 'ADMIN_AI_ACCESS_UNCHANGED') =>
      call('PUT /api/admin/ai/access/{writerId}', { as: owner, params: { writerId }, json, status, ...(code ? { code } : {}) });
    await setAccess(alice.id, { enabled: false }, 400, 'VALIDATION_FAILED');
    await setAccess(alice.id, { enabled: false, note: '  ' }, 400, 'VALIDATION_FAILED');
    await setAccess(alice.id, { enabled: false, note: 'n'.repeat(501) }, 400, 'VALIDATION_FAILED');
    await setAccess(999_999, { enabled: false, note: 'Nobody' }, 404, 'ADMIN_WRITER_NOT_FOUND');
    await setAccess(alice.id, { enabled: true, note: 'Already on' }, 409, 'ADMIN_AI_ACCESS_UNCHANGED');
    expect((await setAccess(alice.id, { enabled: false, note: 'A script rephrasing all day' }, 200)).body).toEqual({
      writerId: alice.id,
      username: alice.username,
      enabled: false,
      changedAt: expect.any(String),
    });

    await call('POST /api/ai/suggest-tags', { as: alice, json: tags, status: 403, code: 'AI_ACCESS_DISABLED' });
    await call('POST /api/ai/fix-writing', { as: alice, json: tags, status: 403, code: 'AI_ACCESS_DISABLED' });
    await call('POST /api/ai/suggest-tags', { as: bob, json: tags, status: 400, code: 'AI_KEY_NOT_CONFIGURED' });
    expect((await call('GET /api/ai/credentials', { as: alice, status: 200 })).body).toEqual(
      expect.objectContaining({ aiAvailable: false, accessDisabled: true }),
    );
    const listed = (await call('GET /api/admin/ai/access', { as: owner, status: 200 })).body;
    expect(listed).toEqual({
      writers: [expect.objectContaining({ id: alice.id, note: 'A script rephrasing all day', disabledBy: 'owner_admin' })],
    });

    await setAccess(alice.id, { enabled: true, note: 'Talked it through' }, 200);
    await call('POST /api/ai/suggest-tags', { as: alice, json: tags, status: 400, code: 'AI_KEY_NOT_CONFIGURED' });
    const bell = (await call('GET /api/notifications', { as: alice, status: 200 })).body as {
      notifications: { type: string; actor: unknown; aiAccess: { enabled: boolean } | null }[];
    };
    expect(bell.notifications.slice(0, 2)).toEqual([
      expect.objectContaining({ type: 'aiAccess', actor: null, aiAccess: { enabled: true } }),
      expect.objectContaining({ type: 'aiAccess', actor: null, aiAccess: { enabled: false } }),
    ]);
    expect(JSON.stringify(bell)).not.toMatch(/script|owner_admin/);
  });
});
