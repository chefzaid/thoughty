import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AI_ACCESS_DISABLED_SETTING } from '@/modules/config/config.service';
import type {
  AdminAiUsageResponseDto,
  AiUsageByKeyDto,
  AiUsageByModelDto,
  AiUsageByTaskDto,
  AiUsagePeriod,
  AiUsageTotalsDto,
  AiUsageWriterDto,
} from './dto';

/** How many writers the report names. */
export const AI_USAGE_TOP_WRITERS = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

const SUMS = `COUNT(*)::int AS requests,
  COALESCE(SUM(prompt_tokens), 0)::bigint AS prompt_tokens,
  COALESCE(SUM(completion_tokens), 0)::bigint AS completion_tokens,
  COALESCE(SUM(reasoning_tokens), 0)::bigint AS reasoning_tokens,
  COALESCE(SUM(total_tokens), 0)::bigint AS total_tokens,
  COALESCE(SUM(cost), 0) AS cost`;

interface SumsRow {
  requests: number | string;
  prompt_tokens: number | string;
  completion_tokens: number | string;
  reasoning_tokens: number | string;
  total_tokens: number | string;
  cost: number | string;
}

const toTotals = (row: SumsRow): AiUsageTotalsDto => ({
  requests: Number(row.requests),
  promptTokens: Number(row.prompt_tokens),
  completionTokens: Number(row.completion_tokens),
  reasoningTokens: Number(row.reasoning_tokens),
  totalTokens: Number(row.total_tokens),
  cost: Number(row.cost),
});

const addTotals = (sum: AiUsageTotalsDto, part: AiUsageTotalsDto): AiUsageTotalsDto => ({
  requests: sum.requests + part.requests,
  promptTokens: sum.promptTokens + part.promptTokens,
  completionTokens: sum.completionTokens + part.completionTokens,
  reasoningTokens: sum.reasoningTokens + part.reasoningTokens,
  totalTokens: sum.totalTokens + part.totalTokens,
  cost: sum.cost + part.cost,
});

const NO_USAGE: AiUsageTotalsDto = {
  requests: 0,
  promptTokens: 0,
  completionTokens: 0,
  reasoningTokens: 0,
  totalTokens: 0,
  cost: 0,
};

/**
 * Admin › AI usage: what `ai_usage_events` recorded over the period (each answered AI call with its task, model,
 * key, tokens and the cost the provider reported), per model, per task, per key, and the writers who used the most
 * tokens, by name and id. The rows hold no text. Rows from before the task was recorded have none (task null); the
 * moderation pre-check's have no writer, so they count everywhere but among the writers.
 */
@Injectable()
export class AdminAiUsageService {
  constructor(private readonly dataSource: DataSource) {}

  async report(days: AiUsagePeriod, now = new Date()): Promise<AdminAiUsageResponseDto> {
    const since = new Date(now.getTime() - days * DAY_MS);
    const [byModelRows, byTaskRows, byKeyRows, writerRows] = (await Promise.all([
      this.dataSource.query(
        `SELECT model, ${SUMS} FROM ai_usage_events WHERE created_at >= $1
          GROUP BY model ORDER BY total_tokens DESC, requests DESC, model`,
        [since],
      ),
      this.dataSource.query(
        `SELECT task, ${SUMS} FROM ai_usage_events WHERE created_at >= $1
          GROUP BY task ORDER BY task IS NULL, total_tokens DESC, requests DESC, task`,
        [since],
      ),
      this.dataSource.query(
        `SELECT credential_source AS key, ${SUMS} FROM ai_usage_events WHERE created_at >= $1
          GROUP BY credential_source ORDER BY credential_source DESC`,
        [since],
      ),
      this.dataSource.query(
        `SELECT u.id, u.username, s.user_id IS NOT NULL AS ai_disabled, w.requests, w.total_tokens, w.cost
           FROM (
             SELECT user_id, COUNT(*)::int AS requests, COALESCE(SUM(total_tokens), 0)::bigint AS total_tokens,
                    COALESCE(SUM(cost), 0) AS cost
               FROM ai_usage_events WHERE created_at >= $1 GROUP BY user_id
           ) w
           JOIN users u ON u.id = w.user_id AND u.deleted_at IS NULL
           LEFT JOIN settings s ON s.user_id = u.id AND s.key = $2
          ORDER BY w.total_tokens DESC, w.requests DESC, u.id
          LIMIT $3`,
        [since, AI_ACCESS_DISABLED_SETTING, AI_USAGE_TOP_WRITERS],
      ),
    ])) as [
      (SumsRow & { model: string })[],
      (SumsRow & { task: AiUsageByTaskDto['task'] })[],
      (SumsRow & { key: 'server' | 'personal' })[],
      { id: number; username: string; ai_disabled: boolean; requests: number; total_tokens: string; cost: string }[],
    ];
    const byKey: AiUsageByKeyDto[] = byKeyRows.map((row) => ({ key: row.key, ...toTotals(row) }));
    const byModel: AiUsageByModelDto[] = byModelRows.map((row) => ({ model: row.model, ...toTotals(row) }));
    const byTask: AiUsageByTaskDto[] = byTaskRows.map((row) => ({ task: row.task, ...toTotals(row) }));
    const topWriters: AiUsageWriterDto[] = writerRows.map((row) => ({
      id: Number(row.id),
      username: row.username,
      aiDisabled: row.ai_disabled === true,
      requests: Number(row.requests),
      totalTokens: Number(row.total_tokens),
      cost: Number(row.cost),
    }));
    return {
      days,
      since: since.toISOString(),
      totals: byKey.reduce<AiUsageTotalsDto>(addTotals, NO_USAGE),
      byModel,
      byTask,
      byKey,
      topWriters,
    };
  }
}
