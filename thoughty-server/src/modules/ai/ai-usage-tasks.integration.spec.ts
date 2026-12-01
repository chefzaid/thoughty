import type { DataSource } from 'typeorm';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { AiChatHistory, AiUsageEvent, AppSetting, Diary, Entry, Setting } from '@/database/entities';
import { AiUsageTask1791590400000 } from '@/database/migrations/1791590400000-ai-usage-task';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { AudioTranscriptionService } from '@/modules/attachments/audio-transcription.service';
import { ConfigService } from '@/modules/config/config.service';
import { EntryTaggingService } from '@/modules/entries/entry-tagging.service';
import { ModerationQueueService } from '@/modules/moderation/moderation-queue.service';
import { StatsJournalAnalysisService } from '@/modules/stats/stats-journal-analysis.service';
import { AiBookComposerService } from './ai-book-composer.service';
import { AiDuplicateService } from './ai-duplicate.service';
import { AiEntriesChatService } from './ai-entries-chat.service';
import { AiJournalRetagService } from './ai-journal-retag.service';
import { AiMemoirFollowUpsService } from './ai-memoir-follow-ups.service';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { AppSettingsCacheService } from '@/common/app-settings';
import { AiPersonalityService } from './ai-personality.service';
import { AiSemanticSearchService } from './ai-semantic-search.service';
import { AI_TASKS, type AiTask } from './ai-tasks';
import { AiUsageService } from './ai-usage.service';
import { AiWeeklyReflectionService } from './ai-weekly-reflection.service';
import { AiYearMoodService } from './ai-year-mood.service';
import { AiService } from './ai.service';

/**
 * Every AI path, run as its route or worker runs it with the provider stubbed, records its usage with the task that
 * made the call: the writer's paths for the writer, the moderation pre-check for no writer.
 */
describePostgres('AI usage per task on PostgreSQL', () => {
  const env = { ...process.env };
  const originalFetch = globalThis.fetch;
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let config: ConfigService;
  let usage: AiUsageService;
  let writer = 0;
  let diaryId = 0;
  let entryId = 0;
  const usageReported = { prompt_tokens: 40, completion_tokens: 10, total_tokens: 50, cost: 0.0005 };

  /** The provider's answer to any request: text for a chat, vectors for embeddings, a transcript for audio. */
  const provider = jest.fn(async (url: string) => {
    if (url.endsWith('/embeddings')) {
      return Response.json({ data: [0, 1, 2].map(() => ({ embedding: [1, 0] })), usage: usageReported });
    }
    if (url.endsWith('/audio/transcriptions')) return Response.json({ text: 'A walk by the sea', usage: usageReported });
    return Response.json({ model: 'provider/answered', choices: [{ message: { content: '{"tags": ["sea"]}' } }], usage: usageReported });
  });

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    [{ id: writer }] = await query(
      `INSERT INTO users (username, email, auth_provider) VALUES ('maya', 'maya@example.com', 'local') RETURNING id`,
    );
    [{ id: diaryId }] = await query(`INSERT INTO diaries (user_id, name, is_default) VALUES ($1, 'Thoughts', true) RETURNING id`, [
      writer,
    ]);
    for (const content of ['A walk by the sea with Sam', 'Another walk by the sea']) {
      [{ id: entryId }] = await query(
        `INSERT INTO entries (user_id, diary_id, date, content, tags, visibility) VALUES ($1, $2, '2026-11-20', $3, '{sea}', 'public')
         RETURNING id`,
        [writer, diaryId, content],
      );
    }
    config = new ConfigService(dataSource.getRepository(Setting));
    usage = new AiUsageService(dataSource.getRepository(AiUsageEvent));
  }, POSTGRES_SETUP_TIMEOUT_MS);

  beforeEach(() => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-server';
    globalThis.fetch = provider as never;
  });

  afterEach(() => {
    process.env = { ...env };
  });

  afterAll(async () => {
    globalThis.fetch = originalFetch;
    await database?.drop();
  });

  it('records the task of every AI path, and the pre-check’s for no writer', async () => {
    const modelDefaults = new AiModelDefaultsService(new AppSettingsCacheService(dataSource.getRepository(AppSetting)));
    const entries = dataSource.getRepository(Entry);
    const ai = new AiService(config, entries, dataSource.getRepository(AiChatHistory), modelDefaults, usage);
    const book = new AiBookComposerService(config, modelDefaults, usage);
    const sample = [{ date: '2026-11-20', content: 'A walk by the sea' }];
    await config.updateConfig(writer, { autoTagMaxTags: '3' });
    const tagging = new EntryTaggingService(config, ai, featureFlagsWith(), dataSource.getRepository(Diary));
    const transcription = new AudioTranscriptionService(
      {
        getOwnedAttachment: async () => ({ id: 1, mimetype: 'audio/mpeg', transcript: null, transcribedAt: null, entry: null }),
        getFileBuffer: async () => Buffer.from('audio'),
        save: async (attachment: unknown) => attachment,
      } as never,
      config,
      usage,
      { assertTextAiAllowed: async () => undefined } as never,
      modelDefaults,
    );
    const moderation = new ModerationQueueService(dataSource, featureFlagsWith(), modelDefaults, usage);
    const paths: [string, AiTask, () => Promise<unknown>][] = [
      ['suggest tags', 'tag', () => ai.suggestTags(writer, { content: 'The sea' })],
      ['tags on save', 'tag', () => tagging.resolveSavedTags(writer, 'A walk by the sea', [], diaryId)],
      ['journal re-tag', 'tag', () => new AiJournalRetagService(config, entries, modelDefaults, usage).createPlan(writer)],
      ['rephrase', 'writing', () => ai.fixWriting(writer, { content: 'The sea' })],
      ['entry chat', 'chat', () => ai.chat(writer, { entryId, entryContent: 'The sea', messages: [{ role: 'user', content: 'Why?' }] })],
      ['chat over entries', 'chat', () =>
        new AiEntriesChatService(config, modelDefaults, usage).reply(writer, [{ date: '2026-11-20', title: null, text: 'Sea' }], [
          { role: 'user', content: 'Why?' },
        ])],
      ['statistics reading', 'tone', () =>
        new StatsJournalAnalysisService(ai).analyze(writer, [{ id: entryId, content: 'Sea', date: '2026-11-20', tags: [] }])],
      ['personality', 'tone', () =>
        new AiPersonalityService(config, modelDefaults, usage).analyze(writer, {
          analyzedEntries: 2, analyzedWords: 9, averageWordsPerEntry: 4, truncatedEntries: 0, fromDate: '2026-11-20',
          toDate: '2026-11-20', topWords: [], topSubjects: [],
        })],
      ['duplicates', 'tone', () => new AiDuplicateService(config, entries, modelDefaults, usage).findDuplicates(writer, {})],
      ['year moods', 'tone', () =>
        new AiYearMoodService(config, modelDefaults, usage).read(writer, [
          { month: '2026-11', entries: [{ date: '2026-11-20', text: 'Sea' }] },
        ])],
      ['entry summary', 'summary', () => ai.summarizeEntry(writer, { entryId })],
      ['weekly reflection', 'summary', () =>
        new AiWeeklyReflectionService(config, modelDefaults, usage).reflect(writer, { from: '2026-11-14', to: '2026-11-20' }, [
          { date: '2026-11-20', text: 'Sea' },
        ])],
      ['inspiration', 'prompt', () => ai.generateInspiration(writer, {})],
      ['memoir follow-ups', 'prompt', () =>
        new AiMemoirFollowUpsService(config, modelDefaults, usage).suggest(writer, { question: 'Where?', answer: 'By the sea', asked: [] })],
      ['book chapter', 'book', () => book.composeBookChapter(writer, 'Sea', sample)],
      ['chapter framing', 'book', () => book.composeChapterFraming(writer, 'Sea', sample)],
      ['search by meaning', 'embedding', () =>
        new AiSemanticSearchService(entries, config, modelDefaults, usage).search(writer, { query: 'sea' })],
      ['transcription', 'transcription', () => transcription.transcribe(writer, 1)],
      ['report pre-check', 'moderation', async () => {
        await query(`INSERT INTO entry_reports (entry_id, reporter_id, reason) VALUES ($1, $2, 'spam')`, [entryId, writer]);
        return moderation.precheckPending();
      }],
    ];
    expect(new Set(paths.map(([, task]) => task))).toEqual(new Set(AI_TASKS));

    for (const [path, task, call] of paths) {
      await query('DELETE FROM ai_usage_events');
      // Only the recording is checked: an answer a path cannot use still used tokens
      await call().catch(() => undefined);
      const rows = (await query(`SELECT user_id, credential_source, task, total_tokens FROM ai_usage_events`)) as unknown[];
      expect({ path, rows }).toEqual({
        path,
        rows: [{ user_id: task === 'moderation' ? null : writer, credential_source: 'server', task, total_tokens: 50 }],
      });
    }
  });

  it('keeps a row without a writer to the moderation pre-check', async () => {
    await expect(
      query(`INSERT INTO ai_usage_events (user_id, credential_source, model, task) VALUES (NULL, 'server', 'm', 'chat')`),
    ).rejects.toThrow(/chk_ai_usage_events_writer/);
    await expect(
      query(`INSERT INTO ai_usage_events (user_id, credential_source, model) VALUES (NULL, 'server', 'm')`),
    ).rejects.toThrow(/chk_ai_usage_events_writer/);
  });

  it('shows the writer their own key’s usage per task, the rows from before the task last', async () => {
    await query('DELETE FROM ai_usage_events');
    process.env.OPENROUTER_API_KEY = '';
    await config.setEncryptedConfig(writer, 'openRouterApiKey', 'sk-or-v1-personal');
    const ai = new AiService(
      config,
      dataSource.getRepository(Entry),
      dataSource.getRepository(AiChatHistory),
      new AiModelDefaultsService(new AppSettingsCacheService(dataSource.getRepository(AppSetting))),
      usage,
    );
    await ai.fixWriting(writer, { content: 'The sea' });
    await ai.fixWriting(writer, { content: 'The sea' });
    await ai.suggestTags(writer, { content: 'The sea' });
    await query(
      `INSERT INTO ai_usage_events (user_id, credential_source, model, total_tokens) VALUES ($1, 'personal', 'old/model', 500),
         ($1, 'server', 'shared/model', 900), ($1, 'personal', 'old/model', 700)`,
      [writer],
    );
    await query(`UPDATE ai_usage_events SET created_at = NOW() - INTERVAL '40 days' WHERE total_tokens = 700`);

    const personal = await usage.getPersonalUsage(writer);

    expect(personal.requests).toBe(4);
    expect(personal.byTask).toEqual([
      { task: 'writing', requests: 2, totalTokens: 100, cost: 0.001 },
      { task: 'tag', requests: 1, totalTokens: 50, cost: 0.0005 },
      { task: null, requests: 1, totalTokens: 500, cost: 0 },
    ]);
    await config.deleteConfig(writer, 'openRouterApiKey');
  });

  it('rolls back without the pre-check’s writerless rows and the task, and forward again', async () => {
    await query('DELETE FROM ai_usage_events');
    await query(
      `INSERT INTO ai_usage_events (user_id, credential_source, model, task) VALUES ($1, 'server', 'm', 'chat'), (NULL, 'server', 'm', 'moderation')`,
      [writer],
    );
    const migration = new AiUsageTask1791590400000();
    const runner = dataSource.createQueryRunner();
    try {
      await migration.down(runner);
      expect(await query(`SELECT user_id FROM ai_usage_events`)).toEqual([{ user_id: writer }]);
      expect(await query(`SELECT 1 FROM information_schema.columns WHERE table_name = 'ai_usage_events' AND column_name = 'task'`)).toEqual([]);
      await expect(query(`INSERT INTO ai_usage_events (credential_source, model) VALUES ('server', 'm')`)).rejects.toThrow(/user_id/);

      await migration.up(runner);
      expect(await query(`SELECT user_id, task FROM ai_usage_events`)).toEqual([{ user_id: writer, task: null }]);
    } finally {
      await runner.release();
    }
  });
});
