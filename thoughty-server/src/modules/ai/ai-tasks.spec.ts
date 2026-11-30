import { AI_MODEL_ID_PATTERN, AI_TASK_WRITER_SETTINGS, AI_TASKS, environmentModel, isAiTask } from './ai-tasks';

describe('AI tasks', () => {
  const env = { ...process.env };

  afterEach(() => {
    process.env = { ...env };
  });

  it('reads each task’s variables in turn, trimmed, else its built-in model', () => {
    delete process.env.OPENROUTER_MODERATION_MODEL;
    delete process.env.OPENROUTER_TAG_MODEL;
    expect(environmentModel('moderation')).toEqual({ model: 'openai/gpt-4o-mini', variable: null });
    process.env.OPENROUTER_TAG_MODEL = 'tags/model';
    expect(environmentModel('moderation')).toEqual({ model: 'tags/model', variable: 'OPENROUTER_TAG_MODEL' });
    expect(environmentModel('chat')).toEqual({ model: 'tags/model', variable: 'OPENROUTER_TAG_MODEL' });
    process.env.OPENROUTER_MODERATION_MODEL = ' moderation/model ';
    expect(environmentModel('moderation')).toEqual({ model: 'moderation/model', variable: 'OPENROUTER_MODERATION_MODEL' });

    delete process.env.OPENROUTER_EMBEDDING_MODEL;
    process.env.OPENROUTER_TRANSCRIPTION_MODEL = '  ';
    expect(environmentModel('embedding').model).toBe('openai/text-embedding-3-small');
    expect(environmentModel('transcription')).toEqual({ model: 'openai/whisper-large-v3', variable: null });
  });

  it('lets writers choose the text tasks only, never search, transcription or the pre-check', () => {
    expect(AI_TASKS.filter((task) => AI_TASK_WRITER_SETTINGS[task] === undefined)).toEqual([
      'embedding',
      'transcription',
      'moderation',
    ]);
    expect(isAiTask('chat')).toBe(true);
    expect(isAiTask('Chat')).toBe(false);
    expect(isAiTask(undefined)).toBe(false);
  });

  it('accepts the shape of OpenRouter model ids and nothing else', () => {
    for (const id of ['openai/gpt-4o-mini', 'meta-llama/llama-3.1-8b-instruct:free', 'anthropic/claude-3.5-haiku', 'openrouter/auto', 'mistralai/Mistral-7B-Instruct']) {
      expect(id).toMatch(AI_MODEL_ID_PATTERN);
    }
    for (const id of ['gpt-4o', 'OpenAI/gpt-4o', '/gpt', 'openai/', 'openai/gpt 4o', 'openai/gpt-4o\n', 'a/b/c', 'openai/gpt:', '<script>/x']) {
      expect(id).not.toMatch(AI_MODEL_ID_PATTERN);
    }
  });
});
