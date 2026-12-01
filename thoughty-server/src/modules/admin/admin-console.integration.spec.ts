import { ForbiddenException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { AiChatHistory, AiUsageEvent, AppSetting, Diary, Entry, NotificationRead, Setting } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { AiBookComposerService } from '@/modules/ai/ai-book-composer.service';
import { AiCredentialsService } from '@/modules/ai/ai-credentials.service';
import { AiDuplicateService } from '@/modules/ai/ai-duplicate.service';
import { AiEntriesChatService } from '@/modules/ai/ai-entries-chat.service';
import { AiJournalRetagService } from '@/modules/ai/ai-journal-retag.service';
import { AiMemoirFollowUpsService } from '@/modules/ai/ai-memoir-follow-ups.service';
import { AiModelDefaultsService } from '@/modules/ai/ai-model-defaults.service';
import { APP_SETTINGS_CACHE_TTL_MS, AppSettingsCacheService } from '@/common/app-settings';
import { resolveAiModel } from '@/modules/ai/ai-model.util';
import { AiPersonalityService } from '@/modules/ai/ai-personality.service';
import { AiSemanticSearchService } from '@/modules/ai/ai-semantic-search.service';
import { AiUsageService } from '@/modules/ai/ai-usage.service';
import { AiWeeklyReflectionService } from '@/modules/ai/ai-weekly-reflection.service';
import { AiYearMoodService } from '@/modules/ai/ai-year-mood.service';
import { AiService } from '@/modules/ai/ai.service';
import { AudioTranscriptionService } from '@/modules/attachments/audio-transcription.service';
import { ConfigService } from '@/modules/config/config.service';
import { EntryTaggingService } from '@/modules/entries/entry-tagging.service';
import { NotificationsService } from '@/modules/social/notifications.service';
import { AdminAiAccessService } from './admin-ai-access.service';
import { AdminAiModelsService } from './admin-ai-models.service';
import { AdminAiUsageService } from './admin-ai-usage.service';
import { collectAiAccessForDownload } from './ai-access-download';

/**
 * The Admin area's AI pages on PostgreSQL. The owner is an admin; Maya and Lena write, Maya with an entry of each
 * kind an AI feature reads. Every AI path is called as each would be by its route, with the provider stubbed.
 */
describePostgres('Admin console on PostgreSQL', () => {
  const env = { ...process.env };
  const originalFetch = globalThis.fetch;
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let config: ConfigService;
  let replica: AiModelDefaultsService;
  let models: AdminAiModelsService;
  let access: AdminAiAccessService;
  const ids = { owner: 0, maya: 0, lena: 0, gone: 0 };
  let entryId = 0;
  let diaryId = 0;
  const fetchMock = jest.fn();

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const log = () =>
    query(`SELECT admin_id, action, task, previous_model, model, writer_id, note FROM admin_actions ORDER BY id`) as Promise<
      Record<string, unknown>[]
    >;
  const answer = (content: string) =>
    Response.json({ model: 'provider/answered', choices: [{ message: { content } }], usage: { total_tokens: 5 } });

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider, is_admin) VALUES ($1, $2, 'local', $3) RETURNING id`,
        [name, `${name}@example.com`, name === 'owner'],
      );
    }
    [{ id: diaryId }] = await query(`INSERT INTO diaries (user_id, name, is_default) VALUES ($1, 'Thoughts', true) RETURNING id`, [
      ids.maya,
    ]);
    for (const content of ['A walk by the sea with Sam', 'Another walk by the sea']) {
      [{ id: entryId }] = await query(
        `INSERT INTO entries (user_id, diary_id, date, content, tags) VALUES ($1, $2, '2026-11-20', $3, '{sea}') RETURNING id`,
        [ids.maya, diaryId, content],
      );
    }
    config = new ConfigService(dataSource.getRepository(Setting));
    replica = new AiModelDefaultsService(new AppSettingsCacheService(dataSource.getRepository(AppSetting)));
    models = new AdminAiModelsService(dataSource, replica);
    access = new AdminAiAccessService(dataSource);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  beforeEach(() => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-server';
    process.env.OPENROUTER_TAG_MODEL = 'env/text';
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as never;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = { ...env };
  });

  afterAll(async () => {
    globalThis.fetch = originalFetch;
    await database?.drop();
  });

  it('runs a task with the writer’s model, else the admin’s, else the environment’s, and logs each change', async () => {
    const services = { configService: config, modelDefaults: replica };
    await expect(models.set(ids.owner, 'chat', 'admin/chat')).resolves.toEqual(
      expect.objectContaining({ task: 'chat', model: 'admin/chat', source: 'override', environmentModel: 'env/text' }),
    );
    // The same model again changes and logs nothing
    await models.set(ids.owner, 'chat', 'admin/chat');

    await expect(resolveAiModel(services, ids.lena, 'chat')).resolves.toBe('admin/chat');
    await expect(resolveAiModel(services, ids.lena, 'tone')).resolves.toBe('env/text');
    await config.updateConfig(ids.maya, { openRouterModel: 'maya/overall' });
    await expect(resolveAiModel(services, ids.maya, 'chat')).resolves.toBe('maya/overall');
    await config.updateConfig(ids.maya, { openRouterChatModel: 'maya/chat' });
    await expect(resolveAiModel(services, ids.maya, 'chat')).resolves.toBe('maya/chat');

    // Through a feature: Lena chats over her entries with the admin's model
    fetchMock.mockResolvedValueOnce(answer('They speak of the sea.'));
    await new AiEntriesChatService(config, replica).reply(ids.lena, [{ date: '2026-11-20', title: null, text: 'Sea' }], [
      { role: 'user', content: 'What do they say?' },
    ]);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).model).toBe('admin/chat');

    // Search by meaning has no writer setting: the override alone
    await models.set(ids.owner, 'embedding', 'admin/embed');
    await config.updateConfig(ids.maya, { openRouterModel: 'maya/overall' });
    await expect(resolveAiModel(services, ids.maya, 'embedding')).resolves.toBe('admin/embed');

    await expect(models.clear(ids.owner, 'chat')).resolves.toEqual(
      expect.objectContaining({ model: 'env/text', source: 'environment', override: null }),
    );
    await expect(models.clear(ids.owner, 'chat')).rejects.toEqual(code('ADMIN_AI_MODEL_NOT_OVERRIDDEN'));
    await expect(resolveAiModel(services, ids.lena, 'chat')).resolves.toBe('env/text');

    const { tasks } = await models.list();
    expect(tasks.find((task) => task.task === 'embedding')?.override).toEqual({
      model: 'admin/embed',
      updatedAt: expect.any(String),
      updatedBy: 'owner',
    });
    expect(await log()).toEqual([
      { admin_id: ids.owner, action: 'ai_model_set', task: 'chat', previous_model: null, model: 'admin/chat', writer_id: null, note: null },
      { admin_id: ids.owner, action: 'ai_model_set', task: 'embedding', previous_model: null, model: 'admin/embed', writer_id: null, note: null },
      { admin_id: ids.owner, action: 'ai_model_clear', task: 'chat', previous_model: 'admin/chat', model: null, writer_id: null, note: null },
    ]);
    await query(`DELETE FROM settings WHERE user_id = $1 AND key LIKE 'openRouter%'`, [ids.maya]);
  });

  it('reaches another replica once its copy of the overrides expires, the admin’s at once', async () => {
    let now = Date.now();
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    const other = new AiModelDefaultsService(new AppSettingsCacheService(dataSource.getRepository(AppSetting)));
    await expect(other.modelFor('tone')).resolves.toBe('env/text');
    await expect(replica.modelFor('tone')).resolves.toBe('env/text');

    await models.set(ids.owner, 'tone', 'admin/tone');

    await expect(replica.modelFor('tone')).resolves.toBe('admin/tone');
    now += APP_SETTINGS_CACHE_TTL_MS - 1_000;
    await expect(other.modelFor('tone')).resolves.toBe('env/text');
    now += 1_000;
    await expect(other.modelFor('tone')).resolves.toBe('admin/tone');
    await models.clear(ids.owner, 'tone');
  });

  it('refuses every AI path of a writer whose AI is off, whichever key, and saves their entries without AI tags', async () => {
    await expect(access.set(ids.owner, ids.maya, { enabled: false, note: 'Scripted rephrasing, 400 an hour' })).resolves.toEqual(
      expect.objectContaining({ writerId: ids.maya, username: 'maya', enabled: false }),
    );
    await expect(access.set(ids.owner, ids.maya, { enabled: false, note: 'Again' })).rejects.toEqual(code('ADMIN_AI_ACCESS_UNCHANGED'));
    await expect(access.set(ids.owner, 999_999, { enabled: false, note: 'n' })).rejects.toEqual(code('ADMIN_WRITER_NOT_FOUND'));

    const entries = dataSource.getRepository(Entry);
    const usage = new AiUsageService(dataSource.getRepository(AiUsageEvent));
    const ai = new AiService(config, entries, dataSource.getRepository(AiChatHistory), replica, usage);
    const book = new AiBookComposerService(config, replica, usage);
    const sample = [{ date: '2026-11-20', content: 'A walk by the sea' }];
    const refused: [string, () => Promise<unknown>][] = [
      ['suggest tags', () => ai.suggestTags(ids.maya, { content: 'The sea' })],
      ['rephrase', () => ai.fixWriting(ids.maya, { content: 'The sea' })],
      ['summary', () => ai.summarizeEntry(ids.maya, { entryId })],
      ['inspiration', () => ai.generateInspiration(ids.maya, {})],
      ['entry chat', () => ai.chat(ids.maya, { entryId, entryContent: 'The sea', messages: [{ role: 'user', content: 'Why?' }] })],
      ['model list', () => ai.listModels(ids.maya)],
      ['book chapter', () => book.composeBookChapter(ids.maya, 'Sea', sample)],
      ['chapter framing', () => book.composeChapterFraming(ids.maya, 'Sea', sample)],
      ['book with AI', () => book.isConfigured(ids.maya)],
      ['personality', () => new AiPersonalityService(config, replica, usage).analyze(ids.maya, {
        analyzedEntries: 2, analyzedWords: 9, averageWordsPerEntry: 4, truncatedEntries: 0, fromDate: '2026-11-20',
        toDate: '2026-11-20', topWords: [], topSubjects: [],
      })],
      ['duplicates', () => new AiDuplicateService(config, entries, replica, usage).findDuplicates(ids.maya, {})],
      ['search by meaning', () => new AiSemanticSearchService(entries, config, replica, usage).search(ids.maya, { query: 'sea' })],
      ['journal re-tag', () => new AiJournalRetagService(config, entries, replica, usage).createPlan(ids.maya)],
      ['year moods', () => new AiYearMoodService(config, replica, usage).read(ids.maya, [{ month: '2026-11', entries: [{ date: '2026-11-20', text: 'Sea' }] }])],
      ['weekly reflection', () => new AiWeeklyReflectionService(config, replica, usage).reflect(ids.maya, { from: '2026-11-14', to: '2026-11-20' }, [{ date: '2026-11-20', text: 'Sea' }])],
      ['chat over entries', () => new AiEntriesChatService(config, replica, usage).reply(ids.maya, [{ date: '2026-11-20', title: null, text: 'Sea' }], [{ role: 'user', content: 'Why?' }])],
      ['memoir follow-ups', () => new AiMemoirFollowUpsService(config, replica, usage).suggest(ids.maya, { question: 'Where?', answer: 'By the sea', asked: [] })],
      ['transcription', () => new AudioTranscriptionService(
        { getOwnedAttachment: async () => ({ id: 1, mimetype: 'audio/mpeg', transcript: null, transcribedAt: null, entry: null }) } as never,
        config, usage, { assertTextAiAllowed: async () => undefined } as never, replica,
      ).transcribe(ids.maya, 1)],
    ];
    for (const [path, call] of refused) {
      await expectApiError(call(), ForbiddenException, 'AI_ACCESS_DISABLED').catch((error: unknown) => {
        throw new Error(`${path}: ${String(error)}`);
      });
    }
    // Her own key does not bring it back
    await query(`INSERT INTO settings (user_id, key, value) VALUES ($1, 'openRouterApiKey', 'not-read')`, [ids.maya]);
    await expectApiError(ai.fixWriting(ids.maya, { content: 'The sea' }), ForbiddenException, 'AI_ACCESS_DISABLED');
    await query(`DELETE FROM settings WHERE user_id = $1 AND key = 'openRouterApiKey'`, [ids.maya]);

    // Unasked AI: the journal reading of the statistics is left out, and an entry saves with the tags it was given
    await expect(ai.analyzeJournal(ids.maya, [{ id: entryId, content: 'Sea', date: '2026-11-20', tags: [] }])).resolves.toBeNull();
    await config.updateConfig(ids.maya, { autoTagMaxTags: '3' });
    const tagging = new EntryTaggingService(config, ai, featureFlagsWith(), dataSource.getRepository(Diary));
    await expect(tagging.resolveSavedTags(ids.maya, 'A walk by the sea', ['walk'], diaryId)).resolves.toEqual(['walk']);
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(new AiCredentialsService(config, usage).getStatus(ids.maya)).resolves.toEqual(
      expect.objectContaining({ source: 'server', aiAvailable: false, accessDisabled: true }),
    );
    // Lena is not affected
    fetchMock.mockResolvedValueOnce(answer('{"tags": ["sea"]}'));
    await expect(ai.suggestTags(ids.lena, { content: 'The sea' })).resolves.toEqual({ tags: ['sea'] });

    await expect(access.listDisabled()).resolves.toEqual({
      writers: [
        { id: ids.maya, username: 'maya', aiDisabledAt: expect.any(String), note: 'Scripted rephrasing, 400 an hour', disabledBy: 'owner' },
      ],
    });
    await expect(access.lookup('MAYA')).resolves.toEqual({ id: ids.maya, username: 'maya', aiDisabledAt: expect.any(String) });
    await expect(access.lookup(String(ids.lena))).resolves.toEqual({ id: ids.lena, username: 'lena', aiDisabledAt: null });

    // Back on: saving tags her entry again
    await access.set(ids.owner, ids.maya, { enabled: true, note: 'Explained by email; the script is gone' });
    fetchMock.mockResolvedValueOnce(answer('{"tags": ["sea", "walk"]}'));
    await expect(tagging.resolveSavedTags(ids.maya, 'A walk by the sea', [], diaryId)).resolves.toEqual(['sea', 'walk']);
    await expect(access.listDisabled()).resolves.toEqual({ writers: [] });
    expect((await log()).filter((row) => row.writer_id !== null)).toEqual([
      { admin_id: ids.owner, action: 'ai_disable', task: null, previous_model: null, model: null, writer_id: ids.maya, note: 'Scripted rephrasing, 400 an hour' },
      { admin_id: ids.owner, action: 'ai_enable', task: null, previous_model: null, model: null, writer_id: ids.maya, note: 'Explained by email; the script is gone' },
    ]);
  });

  it('tells the writer in the bell and the data download, never who nor why', async () => {
    const { notifications, unreadCount } = await new NotificationsService(dataSource.getRepository(NotificationRead)).list(ids.maya);

    expect(unreadCount).toBe(2);
    expect(notifications).toEqual([
      expect.objectContaining({ type: 'aiAccess', actor: null, entry: null, aiAccess: { enabled: true } }),
      expect.objectContaining({ type: 'aiAccess', actor: null, aiAccess: { enabled: false } }),
    ]);
    expect(JSON.stringify(notifications)).not.toMatch(/owner|Scripted|script/);
    const download = await collectAiAccessForDownload(dataSource, ids.maya);
    expect(download).toEqual({
      disabledAt: null,
      changes: [
        { enabled: false, changedAt: expect.any(Date) },
        { enabled: true, changedAt: expect.any(Date) },
      ],
    });
    expect(JSON.stringify(download)).not.toMatch(/owner|Scripted|script/);
    expect((await new NotificationsService(dataSource.getRepository(NotificationRead)).list(ids.lena)).notifications).toEqual([]);
  });

  it('reports usage per model, per task, per key and per writer over the period, leaving out accounts being deleted', async () => {
    const now = new Date();
    const usage = (userId: number | null, source: string, model: string, tokens: number, cost: number, daysAgo = 1, task: string | null = 'chat') =>
      query(
        `INSERT INTO ai_usage_events (user_id, credential_source, model, task, prompt_tokens, completion_tokens, total_tokens, cost, created_at)
         VALUES ($1, $2, $3, $4, $5, 10, $6, $7, $8)`,
        [userId, source, model, task, tokens - 10, tokens, cost, new Date(now.getTime() - daysAgo * 86_400_000)],
      );
    await query('DELETE FROM ai_usage_events');
    await usage(ids.maya, 'server', 'openai/gpt-4o-mini', 100, 0.001, 1, 'tag');
    await usage(ids.maya, 'server', 'openai/gpt-4o-mini', 300, 0.003);
    await usage(ids.lena, 'personal', 'anthropic/claude-3.5-haiku', 200, 0, 1, null);
    await usage(ids.gone, 'server', 'openai/gpt-4o-mini', 1000, 0.01);
    await usage(ids.lena, 'server', 'openai/gpt-4o-mini', 5000, 0.05, 40);
    // The report pre-check, for no writer
    await usage(null, 'server', 'openai/gpt-4o-mini', 60, 0.0006, 2, 'moderation');
    await query('UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1', [ids.gone]);
    await access.set(ids.owner, ids.lena, { enabled: false, note: 'Test' });
    const report = new AdminAiUsageService(dataSource);

    const month = await report.report(30, now);

    expect(month.totals).toEqual({ requests: 5, promptTokens: 1610, completionTokens: 50, reasoningTokens: 0, totalTokens: 1660, cost: 0.0146 });
    expect(month.byModel).toEqual([
      expect.objectContaining({ model: 'openai/gpt-4o-mini', requests: 4, totalTokens: 1460, cost: 0.0146 }),
      expect.objectContaining({ model: 'anthropic/claude-3.5-haiku', requests: 1, totalTokens: 200, cost: 0 }),
    ]);
    expect(month.byTask).toEqual([
      expect.objectContaining({ task: 'chat', requests: 2, totalTokens: 1300, cost: 0.013 }),
      expect.objectContaining({ task: 'tag', requests: 1, totalTokens: 100, cost: 0.001 }),
      expect.objectContaining({ task: 'moderation', requests: 1, totalTokens: 60, cost: 0.0006 }),
      // Recorded before the task was, so last whatever its tokens
      expect.objectContaining({ task: null, requests: 1, totalTokens: 200, cost: 0 }),
    ]);
    expect(month.byKey).toEqual([
      expect.objectContaining({ key: 'server', requests: 4 }),
      expect.objectContaining({ key: 'personal', requests: 1 }),
    ]);
    expect(month.topWriters).toEqual([
      { id: ids.maya, username: 'maya', aiDisabled: false, requests: 2, totalTokens: 400, cost: 0.004 },
      { id: ids.lena, username: 'lena', aiDisabled: true, requests: 1, totalTokens: 200, cost: 0 },
    ]);
    const quarter = await report.report(90, now);
    expect(quarter.totals.totalTokens).toBe(6660);
    expect(quarter.byTask[0]).toEqual(expect.objectContaining({ task: 'chat', totalTokens: 6300 }));
    expect(quarter.topWriters[0]).toEqual(expect.objectContaining({ username: 'lena', totalTokens: 5200 }));
    expect((await report.report(7, now)).byModel).toHaveLength(2);
    await access.set(ids.owner, ids.lena, { enabled: true, note: 'Test over' });
  });

  it('keeps the admin log and the overrides when the admin’s account is purged, and a writer’s rows go with theirs', async () => {
    await models.set(ids.owner, 'summary', 'admin/summary');
    await access.set(ids.owner, ids.lena, { enabled: false, note: 'Before purge' });

    await query('DELETE FROM users WHERE id = $1', [ids.owner]);
    await query('DELETE FROM users WHERE id = $1', [ids.lena]);

    expect(await query(`SELECT value, updated_by FROM app_settings WHERE key = 'ai.model.summary'`)).toEqual([
      { value: 'admin/summary', updated_by: null },
    ]);
    const rows = await log();
    expect(rows.every((row) => row.admin_id === null)).toBe(true);
    expect(rows.some((row) => row.writer_id === ids.lena)).toBe(false);
    expect(rows.filter((row) => row.writer_id === ids.maya)).toHaveLength(2);
    expect(await query(`SELECT 1 FROM settings WHERE user_id = $1`, [ids.lena])).toEqual([]);
  });
});
