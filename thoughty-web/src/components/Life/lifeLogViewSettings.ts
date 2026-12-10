import { LIFE_LOG_STATUSES, type LifeLogFilter } from './lifeLogs';
import type { LifeLogSort } from './lifeLogSort';

/**
 * What a log's panel shows, kept in this browser for each log (ADR 0029 › Logs): the view, the sort, the status filter,
 * the field filter and the grouping, so a log opens as the writer left it. Only those choices are kept, never an item; anything that does
 * not read back as a choice the panel offers is dropped.
 */

export const LOG_VIEWS = ['table', 'cards', 'calendar', 'timeline', 'records', 'matrix'] as const;
export type LogView = (typeof LOG_VIEWS)[number];

export interface LogViewSettings {
  readonly view: LogView;
  readonly sort: LifeLogSort;
  readonly filter: LifeLogFilter;
  /** A choice field's id, or '' for no grouping. */
  readonly groupBy: string;
  /** A field's value the items are kept to, `fieldId:value`, or '' for all. */
  readonly only: string;
}

export const DEFAULT_LOG_VIEW: LogViewSettings = { view: 'table', sort: 'newest', filter: 'all', groupBy: '', only: '' };

const STORAGE_KEY = 'thoughty.lifeLogViews';
/** The most logs kept; the oldest choices go first. */
const KEPT_LOGS = 100;
const SORTS = /^(?:newest|oldest|title|status|field:\d{1,9})$/;
const FILTERS: readonly string[] = ['all', 'logged', ...LIFE_LOG_STATUSES];
/** A log's key: not a bare number, so the logs keep the order they were kept in. */
const keyOf = (logId: number) => `log:${logId}`;

function readAll(): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** The choices kept for a log, each one the panel offers, the defaults for the others. */
export function readLogView(logId: number): LogViewSettings {
  const kept = readAll()[keyOf(logId)];
  if (!kept || typeof kept !== 'object') return DEFAULT_LOG_VIEW;
  const { view, sort, filter, groupBy, only } = kept as Record<string, unknown>;
  return {
    view: LOG_VIEWS.includes(view as LogView) ? (view as LogView) : DEFAULT_LOG_VIEW.view,
    sort: typeof sort === 'string' && SORTS.test(sort) ? (sort as LifeLogSort) : DEFAULT_LOG_VIEW.sort,
    filter: typeof filter === 'string' && FILTERS.includes(filter) ? (filter as LifeLogFilter) : DEFAULT_LOG_VIEW.filter,
    groupBy: typeof groupBy === 'string' && /^\d{0,9}$/.test(groupBy) ? groupBy : DEFAULT_LOG_VIEW.groupBy,
    only: typeof only === 'string' && /^(?:\d{1,9}:\d{1,9})?$/.test(only) ? only : DEFAULT_LOG_VIEW.only,
  };
}

/** Keeps a log's choices, the latest last; nothing when storage is blocked. */
export function saveLogView(logId: number, settings: LogViewSettings): void {
  const all = readAll();
  delete all[keyOf(logId)];
  all[keyOf(logId)] = settings;
  const kept = Object.entries(all).slice(-KEPT_LOGS);
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Storage is blocked or full: the log opens as it does by default next time
  }
}
