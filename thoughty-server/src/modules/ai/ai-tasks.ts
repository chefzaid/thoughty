/**
 * The AI tasks the server runs, each with the model it uses unless a writer or an admin chose another:
 *
 * - `tag`: tag suggestions, auto-tagging on save and re-tagging the journal;
 * - `writing`: rephrasing; `chat`: the entry chat and the chat over entries;
 * - `tone`: tone and mood, the personality reading, duplicates and the year's moods;
 * - `summary`: entry summaries and the weekly reflection; `prompt`: Get Inspired and memoir follow-ups;
 * - `book`: weaving and framing book chapters;
 * - `embedding`: search by meaning; `transcription`: audio notes; `moderation`: the report pre-check.
 */
export const AI_TASKS = [
  'tag',
  'writing',
  'chat',
  'tone',
  'summary',
  'prompt',
  'book',
  'embedding',
  'transcription',
  'moderation',
] as const;
export type AiTask = (typeof AI_TASKS)[number];

export function isAiTask(value: unknown): value is AiTask {
  return (AI_TASKS as readonly unknown[]).includes(value);
}

/**
 * The writer's own model setting for the tasks a writer may choose a model for (Profile › AI Configuration), each
 * falling back to their overall `openRouterModel`. Search by meaning, transcription and the moderation pre-check
 * are the operator's choice alone: an embedding or speech model is not a chat model, and the pre-check reads someone
 * else's entry.
 */
export const AI_TASK_WRITER_SETTINGS: Partial<Record<AiTask, string>> = {
  tag: 'openRouterTagModel',
  writing: 'openRouterWritingModel',
  chat: 'openRouterChatModel',
  tone: 'openRouterToneModel',
  summary: 'openRouterSummaryModel',
  prompt: 'openRouterPromptModel',
  book: 'openRouterBookModel',
};

/** The writer's overall model, for every task in {@link AI_TASK_WRITER_SETTINGS} they set no model of its own for. */
export const AI_WRITER_MODEL_SETTING = 'openRouterModel';

interface AiTaskEnvironment {
  /** The variables read in turn, the first one set wins. */
  readonly variables: readonly string[];
  /** The model when none of them is set. */
  readonly builtIn: string;
}

const TEXT_MODEL: AiTaskEnvironment = { variables: ['OPENROUTER_TAG_MODEL'], builtIn: 'openai/gpt-4o-mini' };

/** Where each task's deployment default comes from: the text tasks share `OPENROUTER_TAG_MODEL`. */
export const AI_TASK_ENVIRONMENT: Record<AiTask, AiTaskEnvironment> = {
  tag: TEXT_MODEL,
  writing: TEXT_MODEL,
  chat: TEXT_MODEL,
  tone: TEXT_MODEL,
  summary: TEXT_MODEL,
  prompt: TEXT_MODEL,
  book: TEXT_MODEL,
  embedding: { variables: ['OPENROUTER_EMBEDDING_MODEL'], builtIn: 'openai/text-embedding-3-small' },
  transcription: { variables: ['OPENROUTER_TRANSCRIPTION_MODEL'], builtIn: 'openai/whisper-large-v3' },
  moderation: { variables: ['OPENROUTER_MODERATION_MODEL', 'OPENROUTER_TAG_MODEL'], builtIn: 'openai/gpt-4o-mini' },
};

export interface EnvironmentModel {
  readonly model: string;
  /** The variable it was read from, or null for the built-in model. */
  readonly variable: string | null;
}

/** The task's model from the environment, read now (the variables are set when the pod starts). */
export function environmentModel(task: AiTask): EnvironmentModel {
  const { variables, builtIn } = AI_TASK_ENVIRONMENT[task];
  for (const variable of variables) {
    const model = process.env[variable]?.trim();
    if (model) return { model, variable };
  }
  return { model: builtIn, variable: null };
}

/**
 * The shape of an OpenRouter model id: a lowercase provider, a slash and the model's name, with an optional variant
 * (`openai/gpt-4o-mini`, `meta-llama/llama-3.1-8b-instruct:free`). Only the shape is checked; OpenRouter is not asked
 * whether the model exists, so an admin can set one before it is listed.
 */
export const AI_MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}\/[A-Za-z0-9][A-Za-z0-9._~+-]{0,119}(?::[A-Za-z0-9._-]{1,15})?$/;
export const AI_MODEL_ID_MAX_LENGTH = 200;
