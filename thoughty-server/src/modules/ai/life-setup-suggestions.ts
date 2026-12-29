import { extractJsonCandidate } from '@/common/utils/json-content.util';
import { LIFE_METRIC_API_FREQUENCIES, type LifeMetricApiFrequency } from '@/modules/life/dto/life-metrics.dto';
import type { LifeTemplateLanguage, LocalizedLifeTemplateCatalog } from '@/modules/life/life-template-catalog';
import {
  SUGGESTED_LIFE_METRIC_TYPES,
  type SuggestedLifeMetricType,
  type SuggestedLifeSetupAreaDto,
  type SuggestedLifeSetupMetricDto,
} from './dto/suggest-life-setup.dto';
import { UNTRUSTED_CONTENT_INSTRUCTION, untrustedBlock } from './untrusted-content';

const MAX_SUGGESTED_AREAS = 6;
const MAX_CUSTOM_METRICS_PER_AREA = 3;
const MAX_METRIC_NAME_LENGTH = 50;

const ALLOWED_TYPES = new Set<string>(SUGGESTED_LIFE_METRIC_TYPES);
const ALLOWED_FREQUENCIES = new Set<string>(LIFE_METRIC_API_FREQUENCIES);

const LANGUAGE_NAME: Record<LifeTemplateLanguage, string> = {
  en: 'English',
  fr: 'French',
  es: 'Spanish',
};

export const LIFE_SETUP_SUGGESTION_INSTRUCTION = [
  'You help someone configure their personal Life tracking areas and metrics based on a short description of their life and goals.',
  'Return only JSON shaped as {"areas":[{"key":"<area_key>","metrics":["<metric_key>"],"logs":["<log_key>"],"newMetrics":[{"name":"...","type":"rating|number","frequency":"day|week|month|quarter|year"}]}]}.',
  'Choose 1 to 6 areas from the provided catalogue that fit their description best.',
  'For each chosen area, pick relevant metric keys and log keys that exist in that area in the catalogue.',
  'Optionally add up to 3 concise custom newMetrics per area (max 50 characters each) when their goals mention something the catalogue does not already cover; do not duplicate catalogue metrics.',
  'Write custom newMetrics names in the requested language.',
  'The writer’s description is in the <description> block.',
  UNTRUSTED_CONTENT_INSTRUCTION,
].join(' ');

export function buildLifeSetupSuggestionPrompt(
  description: string,
  catalog: LocalizedLifeTemplateCatalog,
  language: LifeTemplateLanguage,
): string {
  const catalogLines = catalog.areas.map((area) => {
    const metrics = area.metrics.map((metric) => `${metric.key} (${metric.name})`).join(', ');
    const logs = area.logs.map((log) => `${log.key} (${log.name})`).join(', ');
    return `- ${area.key} (${area.name}): metrics=[${metrics}]${logs ? `; logs=[${logs}]` : ''}`;
  });

  return [
    `Language: ${LANGUAGE_NAME[language]}`,
    'Available catalogue areas:',
    ...catalogLines,
    untrustedBlock('description', description.trim()),
  ].join('\n');
}

function parseCustomMetrics(
  rawMetrics: unknown,
  existingNames: Set<string>,
): SuggestedLifeSetupMetricDto[] {
  if (!Array.isArray(rawMetrics)) return [];
  const result: SuggestedLifeSetupMetricDto[] = [];
  for (const item of rawMetrics) {
    if (result.length >= MAX_CUSTOM_METRICS_PER_AREA) break;
    if (typeof item !== 'object' || item === null) continue;
    const record = item as Record<string, unknown>;
    const name = typeof record.name === 'string'
      ? record.name.replaceAll(/\s+/g, ' ').trim().slice(0, MAX_METRIC_NAME_LENGTH).trim()
      : '';
    const type = typeof record.type === 'string' && ALLOWED_TYPES.has(record.type)
      ? (record.type as SuggestedLifeMetricType)
      : null;
    const frequency = typeof record.frequency === 'string' && ALLOWED_FREQUENCIES.has(record.frequency)
      ? (record.frequency as LifeMetricApiFrequency)
      : null;
    if (!name || !type || !frequency) continue;
    const lower = name.toLowerCase();
    if (existingNames.has(lower)) continue;
    existingNames.add(lower);
    result.push({ name, type, frequency });
  }
  return result;
}

/**
 * Extracts validated catalogue areas, metric keys (with formula inputs expanded), log keys, and sanitized custom metrics
 * from the model's JSON answer. Unknown keys or invalid types are dropped rather than failing the whole suggestion.
 */
export function parseLifeSetupSuggestion(
  rawContent: string,
  catalog: LocalizedLifeTemplateCatalog,
): SuggestedLifeSetupAreaDto[] {
  const candidate = extractJsonCandidate(rawContent, '{');
  if (!candidate) return [];
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    return [];
  }
  if (!Array.isArray(parsed.areas)) return [];

  const areasByKey = new Map(catalog.areas.map((area) => [area.key, area]));
  const seenAreas = new Set<string>();
  const suggestions: SuggestedLifeSetupAreaDto[] = [];

  for (const rawArea of parsed.areas) {
    if (suggestions.length >= MAX_SUGGESTED_AREAS) break;
    if (typeof rawArea !== 'object' || rawArea === null) continue;
    const record = rawArea as Record<string, unknown>;
    const key = typeof record.key === 'string' ? record.key.trim() : '';
    const area = areasByKey.get(key);
    if (!area || seenAreas.has(key)) continue;

    // Keep valid metric keys and expand any formula inputs they depend on
    const pickedMetrics = new Set<string>();
    const pending = Array.isArray(record.metrics)
      ? record.metrics.filter((item): item is string => typeof item === 'string')
      : [];
    while (pending.length > 0) {
      const metricKey = pending.pop()!;
      const metric = area.metrics.find((item) => item.key === metricKey);
      if (!metric || pickedMetrics.has(metricKey)) continue;
      pickedMetrics.add(metricKey);
      pending.push(...metric.inputs);
    }
    const metrics = area.metrics.filter((item) => pickedMetrics.has(item.key)).map((item) => item.key);

    const rawLogs = new Set(Array.isArray(record.logs) ? record.logs.filter((item): item is string => typeof item === 'string') : []);
    const logs = area.logs.filter((log) => rawLogs.has(log.key)).map((log) => log.key);

    const existingNames = new Set(area.metrics.map((metric) => metric.name.toLowerCase()));
    const newMetrics = parseCustomMetrics(record.newMetrics, existingNames);

    if (metrics.length === 0 && logs.length === 0 && newMetrics.length === 0) continue;
    seenAreas.add(key);
    suggestions.push({ key, metrics, logs, newMetrics });
  }

  return suggestions;
}
