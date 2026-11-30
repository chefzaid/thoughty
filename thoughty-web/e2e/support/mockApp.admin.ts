import type { components } from "../../src/generated/openapi";
import { fulfillApiError, fulfillJson, type RouteContext } from "./mockApp.route-utils";

type AiTaskModel = components["schemas"]["AiTaskModelDto"];
type AdminAiUsage = components["schemas"]["AdminAiUsageResponseDto"];
type AiWriter = components["schemas"]["AiWriterDto"];
type AiDisabledWriter = components["schemas"]["AiDisabledWriterDto"];
type SetAiAccess = components["schemas"]["SetAiAccessDto"];

/** The shape `AI_MODEL_ID_PATTERN` (the server's `ai-tasks.ts`) accepts. */
const MODEL_ID = /^[a-z0-9][a-z0-9._-]{0,63}\/[A-Za-z0-9][A-Za-z0-9._~+-]{0,119}(?::[A-Za-z0-9._-]{1,15})?$/;

const TEXT_TASKS = ["tag", "writing", "chat", "tone", "summary", "prompt", "book"] as const;

/** Every task as a deployment with only `OPENROUTER_TAG_MODEL` set lists it, without an override. */
export function defaultAiTasks(): AiTaskModel[] {
  const environment = (task: AiTaskModel["task"], model: string, variable: string | null): AiTaskModel => ({
    task,
    model,
    source: variable ? "environment" : "default",
    environmentModel: model,
    environmentVariable: variable,
    writerChoice: (TEXT_TASKS as readonly string[]).includes(task),
    override: null,
  });
  return [
    ...TEXT_TASKS.map((task) => environment(task, "openai/gpt-4o-mini", "OPENROUTER_TAG_MODEL")),
    environment("embedding", "openai/text-embedding-3-small", null),
    environment("transcription", "openai/whisper-large-v3", null),
    environment("moderation", "openai/gpt-4o-mini", "OPENROUTER_TAG_MODEL"),
  ];
}

export interface MockAdminAiOptions {
  /** The AI tasks Admin › AI models lists; every task without an override by default. */
  tasks?: AiTaskModel[];
  /** The usage report of each period; an empty one when not given. */
  usage?: Partial<Record<7 | 30 | 90, AdminAiUsage>>;
  /** The writers an admin can look up by username or id. */
  writers?: AiWriter[];
  /** The writers with AI off, the most recent first. */
  disabled?: AiDisabledWriter[];
  /** An admin turned AI off for the signed-in writer: their AI requests are refused. */
  selfDisabled?: boolean;
}

/** The Admin area's AI pages, and every change an admin made through them. */
export interface MockAdminAiState {
  tasks: AiTaskModel[];
  usage: Partial<Record<7 | 30 | 90, AdminAiUsage>>;
  writers: AiWriter[];
  disabled: AiDisabledWriter[];
  selfDisabled: boolean;
  modelChanges: { task: string; model: string | null }[];
  accessChanges: (SetAiAccess & { writerId: number })[];
}

export function createMockAdminAiState(options: MockAdminAiOptions = {}): MockAdminAiState {
  return {
    tasks: options.tasks ?? defaultAiTasks(),
    usage: options.usage ?? {},
    writers: options.writers ?? [],
    disabled: options.disabled ?? [],
    selfDisabled: options.selfDisabled ?? false,
    modelChanges: [],
    accessChanges: [],
  };
}

const emptyUsage = (days: 7 | 30 | 90): AdminAiUsage => ({
  days,
  since: new Date(Date.now() - days * 86_400_000).toISOString(),
  totals: { requests: 0, promptTokens: 0, completionTokens: 0, reasoningTokens: 0, totalTokens: 0, cost: 0 },
  byModel: [],
  byTask: [],
  byKey: [],
  topWriters: [],
});

/** `PUT` and `DELETE /api/admin/ai/models/:task`: the id's shape checked, a clear without an override refused. */
async function handleModelRoute({ route, request, state }: RouteContext, task: string): Promise<void> {
  const ai = state.moderation.ai;
  const current = ai.tasks.find((candidate) => candidate.task === task);
  const model = request.method() === "PUT" ? String((request.postDataJSON() as { model?: unknown }).model ?? "").trim() : null;
  if (!current || (model !== null && !MODEL_ID.test(model))) {
    await fulfillApiError(route, 400, "VALIDATION_FAILED", "model must be an OpenRouter model id, such as openai/gpt-4o-mini");
    return;
  }
  if (model === null && !current.override) {
    await fulfillApiError(route, 409, "ADMIN_AI_MODEL_NOT_OVERRIDDEN", "This task has no admin override to clear");
    return;
  }
  const environmentSource = current.environmentVariable ? "environment" : "default";
  const changed: AiTaskModel = model === null
    ? { ...current, model: current.environmentModel, source: environmentSource, override: null }
    : { ...current, model, source: "override", override: { model, updatedAt: new Date().toISOString(), updatedBy: state.user.username } };
  ai.tasks = ai.tasks.map((candidate) => (candidate === current ? changed : candidate));
  ai.modelChanges.push({ task, model });
  await fulfillJson(route, changed);
}

/** `PUT /api/admin/ai/access/:writerId`: a note is required, an unknown writer is 404, no change is 409. */
async function handleAccessRoute({ route, request, state }: RouteContext, writerId: number): Promise<void> {
  const ai = state.moderation.ai;
  const body = request.postDataJSON() as SetAiAccess;
  const note = (body.note ?? "").trim();
  const writer = ai.writers.find((candidate) => candidate.id === writerId)
    ?? ai.disabled.find((candidate) => candidate.id === writerId);
  if (!note || note.length > 500 || typeof body.enabled !== "boolean") {
    await fulfillApiError(route, 400, "VALIDATION_FAILED", "note should not be empty");
  } else if (!writer) {
    await fulfillApiError(route, 404, "ADMIN_WRITER_NOT_FOUND", "No such writer");
  } else if ((writer.aiDisabledAt === null) === body.enabled) {
    await fulfillApiError(route, 409, "ADMIN_AI_ACCESS_UNCHANGED", "AI is already in that state for this writer");
  } else {
    const changedAt = new Date().toISOString();
    const aiDisabledAt = body.enabled ? null : changedAt;
    ai.writers = ai.writers.map((candidate) => (candidate.id === writerId ? { ...candidate, aiDisabledAt } : candidate));
    ai.disabled = body.enabled
      ? ai.disabled.filter((candidate) => candidate.id !== writerId)
      : [{ id: writer.id, username: writer.username, aiDisabledAt: changedAt, note, disabledBy: state.user.username }, ...ai.disabled];
    ai.accessChanges.push({ writerId, enabled: body.enabled, note });
    await fulfillJson(route, { writerId, username: writer.username, enabled: body.enabled, changedAt });
  }
}

/**
 * The Admin area's AI routes (`/api/admin/ai/...`), for an admin (the caller answers `403 ADMIN_ONLY` to anyone
 * else), and the signed-in writer's AI requests refused with `403 AI_ACCESS_DISABLED` while an admin turned AI off
 * for them.
 */
export async function handleAdminAiRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, searchParams, state } = context;
  const ai = state.moderation.ai;
  if (ai.selfDisabled && pathname.startsWith("/api/ai/") && request.method() === "POST") {
    await fulfillApiError(route, 403, "AI_ACCESS_DISABLED", "An admin turned AI features off for your account");
    return true;
  }
  if (!pathname.startsWith("/api/admin/ai/")) return false;
  if (pathname === "/api/admin/ai/models" && request.method() === "GET") {
    await fulfillJson(route, { tasks: ai.tasks, cacheSeconds: 30 });
    return true;
  }
  const model = /^\/api\/admin\/ai\/models\/([a-z]+)$/.exec(pathname);
  if (model && (request.method() === "PUT" || request.method() === "DELETE")) {
    await handleModelRoute(context, model[1]);
    return true;
  }
  if (pathname === "/api/admin/ai/usage" && request.method() === "GET") {
    const days = Number(searchParams.get("days") ?? 30);
    if (days !== 7 && days !== 30 && days !== 90) {
      await fulfillApiError(route, 400, "VALIDATION_FAILED", "days must be one of the following values: 7, 30, 90");
    } else {
      await fulfillJson(route, ai.usage[days] ?? emptyUsage(days));
    }
    return true;
  }
  if (pathname === "/api/admin/ai/access" && request.method() === "GET") {
    await fulfillJson(route, { writers: ai.disabled });
    return true;
  }
  if (pathname === "/api/admin/ai/access/writer" && request.method() === "GET") {
    const wanted = (searchParams.get("writer") ?? "").trim().toLowerCase();
    const writer = ai.writers.find((candidate) => String(candidate.id) === wanted || candidate.username.toLowerCase() === wanted);
    if (writer) await fulfillJson(route, writer);
    else await fulfillApiError(route, 404, "ADMIN_WRITER_NOT_FOUND", "No such writer");
    return true;
  }
  const access = /^\/api\/admin\/ai\/access\/(\d+)$/.exec(pathname);
  if (!access || request.method() !== "PUT") return false;
  await handleAccessRoute(context, Number(access[1]));
  return true;
}
