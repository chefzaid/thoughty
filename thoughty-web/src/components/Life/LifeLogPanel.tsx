import { useEffect, useId, useState } from 'react';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import type { LifeLog, LifeLogItem, LifeLogItemDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { lifeOptions, lifeWords } from './lifeCells';
import LifeLogCards from './LifeLogCards';
import LifeLogItemForm from './LifeLogItemForm';
import LifeLogItemNotes from './LifeLogItemNotes';
import LifeLogCalendarView from './LifeLogCalendarView';
import { filterByField, filterFields, searchLogItems } from './lifeLogSearch';
import { fieldSortWay, sortLogItems, type LifeLogSort } from './lifeLogSort';
import LifeLogMatrixView from './LifeLogMatrixView';
import LifeLogRecordsView from './LifeLogRecordsView';
import LifeLogRecurringSummary from './LifeLogRecurringSummary';
import LifeLogSavedViews from './LifeLogSavedViews';
import LifeLogTimelineView from './LifeLogTimelineView';
import { readLogView, saveLogView, type LogView, type SavedLogView } from './lifeLogViewSettings';
import LifeLogSettings from './LifeLogSettings';
import LifeLogTable from './LifeLogTable';
import { fieldAsMetric, filterLogItems, groupLogItems, LIFE_LOG_STATUSES, LIFE_LOG_STATUS_KEYS, type LifeLogFilter } from './lifeLogs';
import { useLifeEntryLinks } from './useLifeLinks';
import { useLifeLogItems, type LifeLogActions } from './useLifeLogs';

const VIEWS: readonly { view: LogView; key: string; icon: string }[] = [
  { view: 'table', key: 'lifeLogViewTable', icon: 'codicon-table' },
  { view: 'cards', key: 'lifeLogViewCards', icon: 'codicon-preview' },
  { view: 'calendar', key: 'lifeLogViewCalendar', icon: 'codicon-calendar' },
  { view: 'timeline', key: 'lifeLogViewTimeline', icon: 'codicon-milestone' },
  { view: 'records', key: 'lifeLogViewRecords', icon: 'codicon-star-full' },
  { view: 'matrix', key: 'lifeLogViewMatrix', icon: 'codicon-graph' },
];

interface LifeLogPanelProps {
  readonly log: LifeLog;
  /** The area's diary, where an entry about an item goes; null for the default diary. */
  readonly diaryId: number | null;
  readonly fieldLimit: number;
  readonly actions: LifeLogActions;
  readonly language: string;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly onDeleted: () => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/** What an empty list says: the log has no item, none matches the search or the field filter, or none has the status shown. */
function emptyKey(itemCount: number, query: string): string {
  if (itemCount === 0) return 'lifeLogItemsEmpty';
  return query.trim() ? 'lifeLogItemsNoneFound' : 'lifeLogItemsNoneShown';
}

/**
 * One log: its items as a table, as cards or as the year × month matrix, narrowed to a status (the wishlist among
 * them) and grouped by a choice field (a bucket list by region); an item added or changed in its form; the entries
 * written about an item, and a new one; and the log's settings. An archived log's items stay as they are.
 */
function LifeLogPanel({ log, diaryId, fieldLimit, actions, language, onReport, onDeleted, theme, t }: LifeLogPanelProps) {
  const id = useId();
  const items = useLifeLogItems(log.id);
  const words = lifeWords(t);
  // The log opens as the writer left it in this browser
  const [kept] = useState(() => readLogView(log.id));
  const [view, setView] = useState<LogView>(kept.view);
  const [filter, setFilter] = useState<LifeLogFilter>(kept.filter);
  const [sort, setSort] = useState<LifeLogSort>(kept.sort);
  const [query, setQuery] = useState('');
  const [groupBy, setGroupBy] = useState(kept.groupBy);
  const [only, setOnly] = useState(kept.only);
  useEffect(() => saveLogView(log.id, { view, sort, filter, groupBy, only }), [log.id, view, sort, filter, groupBy, only]);
  const [form, setForm] = useState<'add' | LifeLogItem | null>(null);
  const [settings, setSettings] = useState(false);
  const [pendingItem, setPendingItem] = useState<LifeLogItem | null>(null);
  const [pendingLog, setPendingLog] = useState(false);
  const [notesOf, setNotesOf] = useState<number | null>(null);
  const links = useLifeEntryLinks();
  const itemLinks = (links.data ?? []).filter((link) => link.logId === log.id);
  const noteCounts = new Map<number, number>();
  for (const link of itemLinks) if (link.logItemId !== null) noteCounts.set(link.logItemId, (noteCounts.get(link.logItemId) ?? 0) + 1);
  const notesItem = (items.data?.items ?? []).find((item) => item.id === notesOf) ?? null;
  const choices = log.fields.filter((field) => field.type === 'choice');
  const groupField = choices.find((field) => String(field.id) === groupBy) ?? null;
  const editable = !log.archived;

  const saveItem = async (draft: LifeLogItemDraft, item?: LifeLogItem): Promise<string | null> => {
    const outcome = item ? await actions.updateItem(log.id, item.id, draft) : await actions.createItem(log.id, draft);
    if (outcome) return t(outcome);
    setForm(null);
    onReport(null, t(item ? 'lifeLogItemSaved' : 'lifeLogItemAdded', { title: draft.title ?? '' }));
    return null;
  };
  const filtered = filterByField(filterLogItems(items.data?.items ?? [], filter), only, log.fields);
  const shown = sortLogItems(searchLogItems(filtered, query, log.fields), sort, log.fields);
  const filterable = filterFields(log.fields);
  const sortKeys = { highest: 'lifeLogSortHighest', order: 'lifeLogSortInOrder', earliest: 'lifeLogSortEarliest' } as const;
  const viewProps = {
    log,
    groups: groupLogItems(shown, groupField, t),
    words,
    language,
    onEdit: editable ? (item: LifeLogItem) => setForm(item) : null,
    onDelete: editable ? setPendingItem : null,
    onNotes: (item: LifeLogItem) => setNotesOf(item.id),
    noteCounts,
    t,
  };

  return (
    <div className="life-log-panel" role="region" aria-labelledby={`${id}-title`}>
      <div className="life-section-header">
        <h3 id={`${id}-title`} className="life-group-title"><span aria-hidden="true">{log.icon || '🗂️'}</span> {log.name}</h3>
        <div className="life-card-actions">
          {editable && form === null && (
            <button type="button" className="life-button life-button--primary" onClick={() => setForm('add')}>
              <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeLogItemAddButton')}
            </button>
          )}
          <button type="button" className="life-button" aria-expanded={settings} onClick={() => setSettings((open) => !open)}>
            <span className="codicon codicon-settings-gear" aria-hidden="true" /> {t('lifeLogSettings')}
          </button>
          <button type="button" className="life-button" onClick={() => void actions.updateLog(log.id, { archived: !log.archived }).then((outcome) => onReport(outcome, t(log.archived ? 'lifeLogRestored' : 'lifeLogArchived', { name: log.name })))}>
            {t(log.archived ? 'lifeRestore' : 'lifeArchive')}
          </button>
          <button type="button" className="life-icon-button life-danger" onClick={() => setPendingLog(true)} aria-label={t('lifeDeleteNamed', { name: log.name })} title={t('lifeDelete')}>
            <span className="codicon codicon-trash" aria-hidden="true" />
          </button>
        </div>
      </div>
      {log.archived && <p className="life-muted">{t('lifeLogArchivedNote')}</p>}
      {settings && <LifeLogSettings log={log} fieldLimit={fieldLimit} actions={actions} language={language} onReport={onReport} onClose={() => setSettings(false)} theme={theme} t={t} />}
      {form !== null && (
        <LifeLogItemForm
          key={form === 'add' ? 'add' : form.id}
          log={log}
          diaryId={diaryId}
          item={form === 'add' ? undefined : form}
          initialStatus={filter === 'all' || filter === 'logged' ? 'done' : filter}
          language={language}
          onSubmit={(draft) => saveItem(draft, form === 'add' ? undefined : form)}
          onCancel={() => setForm(null)}
          theme={theme}
          t={t}
        />
      )}

      {notesItem && (
        <LifeLogItemNotes
          key={notesItem.id}
          item={notesItem}
          notes={itemLinks.filter((link) => link.logItemId === notesItem.id)}
          diaryId={diaryId}
          editable={editable}
          language={language as Language}
          onReport={onReport}
          onClose={() => setNotesOf(null)}
          t={t}
        />
      )}

      <div className="life-log-toolbar">
        <div className="life-log-views" role="group" aria-label={t('lifeLogViews')}>
          {VIEWS.map((option) => (
            <button key={option.view} type="button" className="life-button" aria-pressed={view === option.view} onClick={() => setView(option.view)}>
              <span className={`codicon ${option.icon}`} aria-hidden="true" /> {t(option.key)}
            </button>
          ))}
        </div>
        {view !== 'matrix' && (
          <>
            <label className="life-field" htmlFor={`${id}-search`}>
              <span>{t('lifeLogSearch')}</span>
              <input id={`${id}-search`} type="search" className="life-input" value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <label className="life-field" htmlFor={`${id}-filter`}>
              <span>{t('lifeLogShow')}</span>
              <select id={`${id}-filter`} className="life-input" value={filter} onChange={(event) => setFilter(event.target.value as LifeLogFilter)}>
                <option value="all">{t('lifeLogShowAll')}</option>
                <option value="logged">{t('lifeLogShowLogged')}</option>
                {LIFE_LOG_STATUSES.map((status) => <option key={status} value={status}>{t(LIFE_LOG_STATUS_KEYS[status])}</option>)}
              </select>
            </label>
            {filterable.length > 0 && (
              <label className="life-field" htmlFor={`${id}-only`}>
                <span>{t('lifeLogOnly')}</span>
                <select id={`${id}-only`} className="life-input" value={only} onChange={(event) => setOnly(event.target.value)}>
                  <option value="">{t('lifeLogOnlyAll')}</option>
                  {filterable.map((field) => (
                    <optgroup key={field.id} label={field.name}>
                      {lifeOptions(fieldAsMetric(field), words).map((option) => (
                        <option key={option.value} value={`${field.id}:${option.value}`}>{option.label}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            )}
            {view !== 'calendar' && view !== 'records' && view !== 'timeline' && (
              <label className="life-field" htmlFor={`${id}-sort`}>
                <span>{t('lifeLogSort')}</span>
                <select id={`${id}-sort`} className="life-input" value={sort} onChange={(event) => setSort(event.target.value as LifeLogSort)}>
                  <option value="newest">{t('lifeLogSortNewest')}</option>
                  <option value="oldest">{t('lifeLogSortOldest')}</option>
                  <option value="title">{t('lifeLogSortTitle')}</option>
                  <option value="status">{t('lifeLogSortStatus')}</option>
                  {log.fields.map((field) => <option key={field.id} value={`field:${field.id}`}>{t(sortKeys[fieldSortWay(field)], { field: field.name })}</option>)}
                </select>
              </label>
            )}
            {choices.length > 0 && view !== 'calendar' && view !== 'records' && view !== 'timeline' && (
              <label className="life-field" htmlFor={`${id}-group`}>
                <span>{t('lifeLogGroupBy')}</span>
                <select id={`${id}-group`} className="life-input" value={groupBy} onChange={(event) => setGroupBy(event.target.value)}>
                  <option value="">{t('lifeLogGroupByNone')}</option>
                  {choices.map((field) => <option key={field.id} value={String(field.id)}>{field.name}</option>)}
                </select>
              </label>
            )}
          </>
        )}
      </div>

      <LifeLogSavedViews
        key={log.id}
        logId={log.id}
        current={{ view, sort, filter, groupBy, only, query }}
        onApply={(saved: SavedLogView) => {
          setView(saved.view);
          setSort(saved.sort);
          setFilter(saved.filter);
          setGroupBy(saved.groupBy);
          setOnly(saved.only);
          setQuery(saved.query);
        }}
        t={t}
      />

      {items.isError && <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>}
      {items.isPending && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {items.data && <LifeLogRecurringSummary log={log} items={items.data.items} language={language} onEdit={viewProps.onEdit} t={t} />}
      {items.data && view === 'matrix' && <LifeLogMatrixView log={log} items={items.data.items} language={language} t={t} />}
      {items.data && view !== 'matrix' && shown.length === 0 && (
        <p className="life-empty">{t(emptyKey(items.data.items.length, `${query}${only}`))}</p>
      )}
      {items.data && view === 'table' && shown.length > 0 && <LifeLogTable {...viewProps} />}
      {items.data && view === 'cards' && shown.length > 0 && <LifeLogCards {...viewProps} />}
      {items.data && view === 'timeline' && shown.length > 0 && <LifeLogTimelineView items={shown} language={language as Language} onEdit={viewProps.onEdit} t={t} />}
      {items.data && view === 'records' && shown.length > 0 && <LifeLogRecordsView log={log} items={shown} language={language as Language} t={t} />}
      {items.data && view === 'calendar' && shown.length > 0 && <LifeLogCalendarView items={shown} language={language as Language} onEdit={viewProps.onEdit} t={t} />}

      <ConfirmModal
        isOpen={pendingItem !== null}
        onClose={() => setPendingItem(null)}
        onConfirm={() => {
          const item = pendingItem;
          setPendingItem(null);
          if (item) void actions.deleteItem(log.id, item.id).then((outcome) => onReport(outcome, t('lifeLogItemDeleted', { title: item.title })));
        }}
        title={t('lifeLogItemDeleteTitle', { title: pendingItem?.title ?? '' })}
        message={t('lifeLogItemDeleteMessage')}
        theme={theme}
        t={t}
      />
      <ConfirmModal
        isOpen={pendingLog}
        onClose={() => setPendingLog(false)}
        onConfirm={() => {
          setPendingLog(false);
          void actions.deleteLog(log.id).then((outcome) => {
            onReport(outcome, t('lifeLogDeleted', { name: log.name }));
            if (!outcome) onDeleted();
          });
        }}
        title={t('lifeLogDeleteTitle', { name: log.name })}
        message={t(log.itemCount > 0 ? 'lifeLogDeleteItemsMessage' : 'lifeLogDeleteMessage')}
        theme={theme}
        t={t}
      />
    </div>
  );
}

export default LifeLogPanel;
