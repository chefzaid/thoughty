import { REPORT_SEVERITIES, type ReportReason, type ReportSeverity, type ReportSubject } from '@/database/entities';
import { requestOpenRouterCompletion } from '@/modules/ai/openrouter-chat';
import type { OpenRouterUsageReporter } from '@/modules/ai/ai-usage.service';
import { UNTRUSTED_CONTENT_INSTRUCTION, untrustedBlock } from '@/modules/ai/untrusted-content';

/** How much of an entry the pre-check reads. */
export const PRECHECK_CONTENT_LIMIT = 10_000;
/** How long a rationale is kept. */
export const PRECHECK_RATIONALE_LIMIT = 300;

/**
 * The key of the pre-check: the deployment's shared `OPENROUTER_API_KEY` only. The reporter's personal key would tie
 * the request to them at the provider, and the writer never chose to send this entry; the writer's own local model
 * runs in their browser, out of the server's reach. Null when none is set: reports then queue unchecked.
 */
export function moderationApiKey(): string | null {
  return process.env.OPENROUTER_API_KEY?.trim() || null;
}

const REASON_LABELS: Record<ReportReason, string> = {
  violence: 'violence or threats',
  hate: 'hate',
  harassment: 'harassment',
  self_harm: 'self-harm',
  sexual: 'sexual content',
  spam: 'spam',
  other: 'something else against the community rules',
};

const SYSTEM_PROMPT = [
  'You help a human moderator of a journaling community triage reports about entries writers shared.',
  'Read the entry and judge how seriously it matches the reason it was reported for.',
  'Answer with JSON only: {"severity": "none" | "low" | "medium" | "high", "rationale": "<one or two short sentences>"}.',
  '"high" is a credible threat, a call for violence, or content that is clearly illegal; "none" is nothing that matches.',
  'For self-harm, judge the risk to the writer; never judge the writer as a person.',
  'Write the rationale in English, without quoting more than a few words of the entry.',
  UNTRUSTED_CONTENT_INSTRUCTION,
].join(' ');

/** What a report sends the pre-check: the entry's title and text, or (`subject` `ai_chat`) the shared chat as text. */
export interface PrecheckContent {
  title: string | null;
  content: string;
  subject?: ReportSubject;
}

const AI_CHAT_NOTE =
  'What was reported is a conversation the writer had with an AI assistant about their entry and shared under it; ' +
  'judge the whole conversation.';

/**
 * The prompt for one report: the reason and the entry's title and text (or the shared AI chat's messages), nothing
 * else. Neither the reporter (their name, account or note) nor the writer's name is ever part of it.
 */
export function buildPrecheckPrompt(reason: ReportReason, entry: PrecheckContent): { system: string; user: string } {
  const text = [entry.title?.trim(), entry.content].filter(Boolean).join('\n\n').slice(0, PRECHECK_CONTENT_LIMIT);
  const block = entry.subject === 'ai_chat' ? `${AI_CHAT_NOTE}\n\n${untrustedBlock('conversation', text)}` : untrustedBlock('entry', text);
  return {
    system: SYSTEM_PROMPT,
    user: `Reported for: ${REASON_LABELS[reason]}.\n\n${block}`,
  };
}

export interface PrecheckResult {
  severity: ReportSeverity;
  rationale: string;
  model: string;
}

/** The severity and rationale of a model's answer, or null when it is not the JSON asked for. */
export function parsePrecheckAnswer(text: string): Omit<PrecheckResult, 'model'> | null {
  const json = /\{[\s\S]*\}/.exec(text)?.[0];
  if (!json) return null;
  try {
    const parsed = JSON.parse(json) as { severity?: unknown; rationale?: unknown };
    const severity = REPORT_SEVERITIES.find((value) => value === parsed.severity);
    const rationale = typeof parsed.rationale === 'string' ? parsed.rationale.trim() : '';
    if (!severity || !rationale) return null;
    return { severity, rationale: rationale.slice(0, PRECHECK_RATIONALE_LIMIT) };
  } catch {
    return null;
  }
}

/**
 * Classifies an entry against the reason it was reported for, with `model` (the `moderation` task's: an admin's
 * override, else `OPENROUTER_MODERATION_MODEL`, else `OPENROUTER_TAG_MODEL`, else `openai/gpt-4o-mini`; the operator's
 * choice, never a writer's, as no writer's model setting applies to someone else's entry); null when no AI is set up
 * or it fails. `onUsage` records what an answer reports using (for the `moderation` task, for no writer).
 */
export async function precheckEntry(
  reason: ReportReason,
  entry: PrecheckContent,
  model: string,
  onUsage?: OpenRouterUsageReporter,
): Promise<PrecheckResult | null> {
  const apiKey = moderationApiKey();
  if (!apiKey) return null;
  const prompt = buildPrecheckPrompt(reason, entry);
  const answer = await requestOpenRouterCompletion({
    apiKey,
    model,
    temperature: 0,
    messages: [
      { role: 'system', content: prompt.system },
      { role: 'user', content: prompt.user },
    ],
  });
  if (answer) await onUsage?.(answer.response, model);
  const result = answer ? parsePrecheckAnswer(answer.text) : null;
  return result ? { ...result, model } : null;
}
