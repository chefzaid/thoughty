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

/** A named combination of view, sort, filters, grouping and search saved for a log in this browser. */
export interface SavedLogView extends LogViewSettings {
  readonly id: string;
  readonly name: string;
  readonly query: string;
}

export const DEFAULT_LOG_VIEW: LogViewSettings = { view: 'table', sort: 'newest', filter: 'all', groupBy: '', only: '' };

const STORAGE_KEY = 'thoughty.lifeLogViews';
const SAVED_VIEWS_KEY = 'thoughty.lifeLogSavedViews';
/** The most logs kept; the oldest choices go first. */
const KEPT_LOGS = 100;
/** The most named saved views kept for one log. */
export const MAX_SAVED_LOG_VIEWS = 20;
export const MAX_SAVED_LOG_VIEW_NAME = 40;
const MAX_SAVED_QUERY = 100;
const SORTS = /^(?:newest|oldest|title|status|field:\d{1,9})$/;
const FILTERS: readonly string[] = ['all', 'logged', ...LIFE_LOG_STATUSES];
/** A log's key: not a bare number, so the logs keep the order they were kept in. */
const keyOf = (logId: number) => `log:${logId}`;

function readMap(storageKey: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(globalThis.localStorage?.getItem(storageKey) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function writeMap(storageKey: string, map: Record<string, unknown>): void {
  const kept = Object.entries(map).slice(-KEPT_LOGS);
  try {
    globalThis.localStorage?.setItem(storageKey, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Storage is blocked or full: the log opens as it does by default next time
  }
}

function sanitizeSettings(raw: Record<string, unknown>): LogViewSettings {
  const { view, sort, filter, groupBy, only } = raw;
  return {
    view: LOG_VIEWS.includes(view as LogView) ? (view as LogView) : DEFAULT_LOG_VIEW.view,
    sort: typeof sort === 'string' && SORTS.test(sort) ? (sort as LifeLogSort) : DEFAULT_LOG_VIEW.sort,
    filter: typeof filter === 'string' && FILTERS.includes(filter) ? (filter as LifeLogFilter) : DEFAULT_LOG_VIEW.filter,
    groupBy: typeof groupBy === 'string' && /^\d{0,9}$/.test(groupBy) ? groupBy : DEFAULT_LOG_VIEW.groupBy,
    only: typeof only === 'string' && /^(?:\d{1,9}:-?\d{1,9})?$/.test(only) ? only : DEFAULT_LOG_VIEW.only,
  };
}

/** The choices kept for a log, each one the panel offers, the defaults for the others. */
export function readLogView(logId: number): LogViewSettings {
  const kept = readMap(STORAGE_KEY)[keyOf(logId)];
  if (!kept || typeof kept !== 'object') return DEFAULT_LOG_VIEW;
  return sanitizeSettings(kept as Record<string, unknown>);
}

/** Keeps a log's choices, the latest last; nothing when storage is blocked. */
export function saveLogView(logId: number, settings: LogViewSettings): void {
  const all = readMap(STORAGE_KEY);
  delete all[keyOf(logId)];
  all[keyOf(logId)] = settings;
  writeMap(STORAGE_KEY, all);
}

/** Named saved views for one log, sanitized and capped at `MAX_SAVED_LOG_VIEWS`. */
export function readSavedLogViews(logId: number): SavedLogView[] {
  const raw = readMap(SAVED_VIEWS_KEY)[keyOf(logId)];
  if (!Array.isArray(raw)) return [];
  const views: SavedLogView[] = [];
  const seenNames = new Set<string>();
  for (const item of raw) {
    if (views.length >= MAX_SAVED_LOG_VIEWS) break;
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const name = typeof record.name === 'string' ? record.name.trim().slice(0, MAX_SAVED_LOG_VIEW_NAME).trim() : '';
    const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : '';
    if (!name || !id || seenNames.has(name.toLowerCase())) continue;
    seenNames.add(name.toLowerCase());
    const query = typeof record.query === 'string' ? record.query.slice(0, MAX_SAVED_QUERY) : '';
    views.push({ id, name, query, ...sanitizeSettings(record) });
  }
  return views;
}

function writeSavedLogViews(logId: number, views: readonly SavedLogView[]): void {
  const all = readMap(SAVED_VIEWS_KEY);
  delete all[keyOf(logId)];
  if (views.length > 0) {
    all[keyOf(logId)] = views.slice(0, MAX_SAVED_LOG_VIEWS);
  }
  writeMap(SAVED_VIEWS_KEY, all);
}

/** Saves (or updates by case-insensitive name) a named view for a log; returns the updated list. */
export function saveNamedLogView(
  logId: number,
  rawName: string,
  current: LogViewSettings & { readonly query: string },
): SavedLogView[] {
  const name = rawName.trim().slice(0, MAX_SAVED_LOG_VIEW_NAME).trim();
  const existing = readSavedLogViews(logId);
  if (!name) return existing;
  const query = current.query.slice(0, MAX_SAVED_QUERY);
  const matchIndex = existing.findIndex((item) => item.name.toLowerCase() === name.toLowerCase());
  const next = matchIndex >= 0
    ? existing.map((item, index) => (index === matchIndex ? { ...current, query, id: item.id, name } : item))
    : existing.length < MAX_SAVED_LOG_VIEWS
      ? [...existing, { ...current, query, id: `v-${Date.now()}-${existing.length + 1}`, name }]
      : existing;
  writeSavedLogViews(logId, next);
  return next;
}

/** Removes a named saved view by id and returns the remaining views. */
export function deleteSavedLogView(logId: number, viewId: string): SavedLogView[] {
  const next = readSavedLogViews(logId).filter((item) => item.id !== viewId);
  writeSavedLogViews(logId, next);
  return next;
}

/** Whether the toolbar's current state matches a saved view. */
export function matchesSavedLogView(
  saved: SavedLogView,
  current: LogViewSettings & { readonly query: string },
): boolean {
  return saved.view === current.view
    && saved.sort === current.sort
    && saved.filter === current.filter
    && saved.groupBy === current.groupBy
    && saved.only === current.only
    && saved.query === current.query;
}
