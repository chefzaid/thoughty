import { useState, type ReactNode } from 'react';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import { useQuietMode } from '../QuietMode/quietMode';
import type { LifeMetric, LifeMetricDraft, LifeSubArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import LifeMetricForm from './LifeMetricForm';
import { reorderWithin } from './lifeOrder';
import LifeReorderHandle, { LifeReorderHelp } from './LifeReorder';
import { lifeNumberFormat } from './lifeValues';
import { useDragOrder } from './useDragOrder';
import type { LifeOutcome } from './useLife';

interface LifeMetricListProps {
  readonly metrics: readonly LifeMetric[];
  readonly subAreas: readonly LifeSubArea[];
  readonly limit: number;
  readonly language: Language;
  readonly onCreate: (draft: LifeMetricDraft) => LifeOutcome;
  readonly onUpdate: (id: number, changes: Partial<LifeMetricDraft> & { archived?: boolean }) => LifeOutcome;
  readonly onReorder: (ids: number[]) => LifeOutcome;
  readonly onDelete: (id: number) => LifeOutcome;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/** What a metric is, in a line: its type and scale or unit, how often it is tracked, and which way is better. */
function metricSummary(metric: LifeMetric, language: Language, t: TranslationFunction): string {
  const format = lifeNumberFormat(language);
  const range = metric.minValue !== null || metric.maxValue !== null
    ? `${metric.minValue === null ? '' : format(metric.minValue)}–${metric.maxValue === null ? '' : format(metric.maxValue)}`
    : '';
  const kind = metric.type === 'rating'
    ? t('lifeSummaryRating', { range })
    : [t('lifeMetricTypeNumber'), metric.unit, range].filter(Boolean).join(' · ');
  const direction = { higher: 'lifeDirectionHigher', lower: 'lifeDirectionLower', neutral: 'lifeDirectionNeutral' }[metric.direction];
  return [kind, t(metric.frequency === 'month' ? 'lifeFrequencyMonth' : 'lifeFrequencyYear'), t(direction)].join(' · ');
}

/**
 * An area's metrics, grouped by sub-area (those without one first), each moved inside its group by dragging or with
 * the arrow keys on its handle; archived metrics keep their values and wait in their own list.
 */
function LifeMetricList({ metrics, subAreas, limit, language, onCreate, onUpdate, onReorder, onDelete, onReport, theme, t }: LifeMetricListProps) {
  const quiet = useQuietMode();
  const [form, setForm] = useState<'add' | number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LifeMetric | null>(null);
  const active = metrics.filter((metric) => !metric.archived);
  const archived = metrics.filter((metric) => metric.archived);
  const known = new Set(subAreas.map((subArea) => subArea.id));
  const groups = [
    { id: 'none', title: subAreas.length > 0 ? t('lifeMetricNoSubArea') : null, items: active.filter((metric) => metric.subAreaId === null || !known.has(metric.subAreaId)) },
    ...subAreas.map((subArea) => ({ id: String(subArea.id), title: subArea.name, items: active.filter((metric) => metric.subAreaId === subArea.id) })),
  ].filter((group) => group.items.length > 0);

  const save = async (draft: LifeMetricDraft, metric?: LifeMetric): Promise<string | null> => {
    const outcome = metric ? await onUpdate(metric.id, draft) : await onCreate(draft);
    if (outcome) return t(outcome);
    setForm(null);
    onReport(null, t(metric ? 'lifeMetricSaved' : 'lifeMetricAdded', { name: draft.name }));
    return null;
  };

  const run = async (request: LifeOutcome, done: string) => onReport(await request, done);

  const row = (metric: LifeMetric, handle?: ReactNode) => (
    <div className="life-metric">
      {handle}
      <div className="life-card-text">
        <p className="life-metric-name">{metric.name}</p>
        <p className="life-muted">{metricSummary(metric, language, t)}</p>
        {metric.helpText && <p className="life-muted privacy-text">{metric.helpText}</p>}
        {!quiet && metric.valueCount > 0 && <p className="life-muted">{pluralPhrase(t, 'lifeValueCount', metric.valueCount, language)}</p>}
      </div>
      <div className="life-card-actions">
        {!metric.archived && (
          <button type="button" className="life-icon-button" onClick={() => setForm(metric.id)} aria-label={t('lifeEditNamed', { name: metric.name })} title={t('lifeEdit')}>
            <span className="codicon codicon-edit" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="life-icon-button"
          onClick={() => void run(onUpdate(metric.id, { archived: !metric.archived }), t(metric.archived ? 'lifeMetricRestored' : 'lifeMetricArchived', { name: metric.name }))}
          aria-label={t(metric.archived ? 'lifeRestoreNamed' : 'lifeArchiveNamed', { name: metric.name })}
          title={t(metric.archived ? 'lifeRestore' : 'lifeArchive')}
        >
          <span className={`codicon codicon-${metric.archived ? 'discard' : 'archive'}`} aria-hidden="true" />
        </button>
        <button type="button" className="life-icon-button life-danger" onClick={() => setPendingDelete(metric)} aria-label={t('lifeDeleteNamed', { name: metric.name })} title={t('lifeDelete')}>
          <span className="codicon codicon-trash" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <section className="life-section" aria-labelledby="life-metrics-title">
      <div className="life-section-header">
        <h2 id="life-metrics-title" className="life-section-title">{t('lifeMetrics')}</h2>
        {form === null && metrics.length < limit && (
          <button type="button" className="life-button life-button--primary" onClick={() => setForm('add')}>
            <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeMetricAddTitle')}
          </button>
        )}
      </div>
      {metrics.length >= limit && <p className="life-muted">{t('lifeMetricLimit', { limit })}</p>}
      {form === 'add' && <LifeMetricForm subAreas={subAreas} onSubmit={(draft) => save(draft)} onCancel={() => setForm(null)} t={t} />}
      {active.length === 0 && form !== 'add' && <p className="life-empty">{t('lifeMetricsEmpty')}</p>}
      {groups.length > 0 && <LifeReorderHelp t={t} />}
      {groups.map((group) => (
        <MetricGroup
          key={group.id}
          title={group.title}
          items={group.items}
          onMove={(from, to) => {
            const name = group.items[from]?.name ?? '';
            const ids = reorderWithin(metrics.map((metric) => metric.id), group.items.map((metric) => metric.id), from, to);
            void run(onReorder(ids), t('lifeMoved', { name, position: to + 1, count: group.items.length }));
          }}
          render={(metric, handle) => (form === metric.id
            ? <LifeMetricForm metric={metric} subAreas={subAreas} onSubmit={(draft) => save(draft, metric)} onCancel={() => setForm(null)} t={t} />
            : row(metric, handle))}
          editing={form}
          t={t}
        />
      ))}
      {archived.length > 0 && (
        <>
          <h3 className="life-group-title">{t('lifeArchivedMetrics')}</h3>
          <p className="life-muted">{t('lifeArchivedMetricsHelp')}</p>
          <ul className="life-list">{archived.map((metric) => <li key={metric.id}>{row(metric)}</li>)}</ul>
        </>
      )}
      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          const metric = pendingDelete;
          setPendingDelete(null);
          if (metric) void run(onDelete(metric.id), t('lifeMetricDeleted', { name: metric.name }));
        }}
        title={t('lifeMetricDeleteTitle', { name: pendingDelete?.name ?? '' })}
        message={t(pendingDelete && pendingDelete.valueCount > 0 ? 'lifeMetricDeleteValuesMessage' : 'lifeMetricDeleteMessage')}
        theme={theme}
        t={t}
      />
    </section>
  );
}

interface MetricGroupProps {
  readonly title: string | null;
  readonly items: readonly LifeMetric[];
  readonly onMove: (from: number, to: number) => void;
  readonly render: (metric: LifeMetric, handle: ReactNode) => ReactNode;
  readonly editing: 'add' | number | null;
  readonly t: TranslationFunction;
}

/** The metrics of one sub-area, in their order. */
function MetricGroup({ title, items, onMove, render, editing, t }: MetricGroupProps) {
  const dragProps = useDragOrder(onMove);
  return (
    <>
      {title && <h3 className="life-group-title">{title}</h3>}
      <ul className="life-list">
        {items.map((metric, index) => (
          <li key={metric.id} {...(editing === metric.id ? {} : dragProps(index))}>
            {render(metric, <LifeReorderHandle name={metric.name} index={index} count={items.length} onMove={onMove} t={t} />)}
          </li>
        ))}
      </ul>
    </>
  );
}

export default LifeMetricList;
