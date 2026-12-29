import { extractJsonCandidate } from '@/common/utils/json-content.util';
import { UNTRUSTED_CONTENT_INSTRUCTION, untrustedBlock } from './untrusted-content';
import { CLINICAL_TERMS } from './year-mood-analysis';

export interface WeeklyReflectionEntry {
  /** `YYYY-MM-DD` */
  date: string;
  text: string;
}

/** Optional non-sensitive Life tracking context for the week, included only when the writer opts in. */
export interface WeeklyReflectionLifeContext {
  lifeScore: number | null;
  areaScores: Array<{ areaName: string; score: number }>;
  logs: Array<{ logName: string; count: number; titles: string[] }>;
}

export interface WeeklyReflectionReading {
  themes: string[];
  summary: string;
  question: string;
}

const MAX_THEMES = 4;
const MAX_THEME_LENGTH = 40;
const MAX_SUMMARY_LENGTH = 400;
const MAX_QUESTION_LENGTH = 240;

export const WEEKLY_REFLECTION_INSTRUCTIONS = [
  'You read one person\'s journal entries from the past seven days and help them reflect on their week.',
  'Return only JSON shaped as {"themes":["..."],"summary":"...","question":"..."}.',
  'themes lists one to four subjects or feelings that came back in the entries, each one to three lowercase words, the most present first.',
  'summary is at most two short sentences on how the week went, addressed to the writer as "you", with no markdown.',
  'question is one open question for the week ahead, under 25 words, that builds on what they wrote and invites them to write; it gives no advice.',
  'Ground everything in the entries. Do not diagnose, label conditions, or act as a therapist.',
  'Write the themes, the summary and the question in the predominant language of the entries.',
  'The entries are the <journal_entries> block after the "Week" line, one per line with its date.',
  'When a <life_tracking> block is present, it holds the writer\'s non-sensitive area scores (out of 10) and log highlights for the week; you may weave them into the themes, summary, or question alongside the entries.',
  UNTRUSTED_CONTENT_INSTRUCTION,
].join(' ');

function formatLifeContext(life: WeeklyReflectionLifeContext): string {
  const lines: string[] = [];
  if (life.lifeScore !== null) {
    lines.push(`Life score: ${life.lifeScore.toFixed(1)}/10`);
  }
  if (life.areaScores.length > 0) {
    lines.push(`Area scores: ${life.areaScores.map((area) => `${area.areaName} ${area.score.toFixed(1)}/10`).join(', ')}`);
  }
  if (life.logs.length > 0) {
    lines.push('Log highlights:');
    for (const log of life.logs) {
      const titles = log.titles.filter(Boolean).join(', ');
      lines.push(titles ? `- ${log.logName} (${log.count}): ${titles}` : `- ${log.logName} (${log.count})`);
    }
  }
  return lines.join('\n');
}

export function buildWeeklyReflectionPrompt(
  week: { from: string; to: string },
  entries: WeeklyReflectionEntry[],
  life?: WeeklyReflectionLifeContext | null,
): string {
  const parts = [
    `Week ${week.from} to ${week.to}`,
    untrustedBlock('journal_entries', entries.map((entry) => `- ${entry.date}: ${entry.text}`).join('\n')),
  ];
  const lifeText = life ? formatLifeContext(life) : '';
  if (lifeText) {
    parts.push(untrustedBlock('life_tracking', lifeText));
  }
  return parts.join('\n');
}

const oneLine = (value: unknown, maxLength: number): string =>
  typeof value === 'string' ? value.replaceAll(/\s+/g, ' ').trim().slice(0, maxLength).trim() : '';

function parseThemes(value: unknown): string[] {
  const themes = new Set<string>();
  for (const item of Array.isArray(value) ? value : []) {
    const theme = oneLine(item, MAX_THEME_LENGTH).toLowerCase();
    if (theme && !CLINICAL_TERMS.test(theme)) {
      themes.add(theme);
    }
  }
  return [...themes].slice(0, MAX_THEMES);
}

/** The themes, summary and question, cut to their limits, or null when any is missing or reads as a diagnosis. */
export function parseWeeklyReflection(rawContent: string): WeeklyReflectionReading | null {
  const candidate = extractJsonCandidate(rawContent, '{') ?? '{}';
  try {
    const parsed = JSON.parse(candidate) as Record<string, unknown>;
    const themes = parseThemes(parsed.themes);
    const summary = oneLine(parsed.summary, MAX_SUMMARY_LENGTH);
    const question = oneLine(parsed.question, MAX_QUESTION_LENGTH);
    if (themes.length === 0 || !summary || !question || CLINICAL_TERMS.test(summary) || CLINICAL_TERMS.test(question)) {
      return null;
    }
    return { themes, summary, question };
  } catch {
    return null;
  }
}
