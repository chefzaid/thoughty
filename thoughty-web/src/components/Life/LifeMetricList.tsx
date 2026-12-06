import { useState, type ReactNode } from 'react';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import { useQuietMode } from '../QuietMode/quietMode';
import type { LifeEra, LifeMetric, LifeMetricDraft, LifeMetricSuccessorDraft, LifeScale, LifeSubArea, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { datesText } from './lifeDates';
import { formulaForDisplay } from './lifeFormula';
import LifeMetricForm from './LifeMetricForm';
import { reorderWithin } from './lifeOrder';
import LifeReorderHandle, { LifeReorderHelp } from './LifeReorder';
import { lifeMetricSummary, lifePlanSummary } from './lifeMetricSummary';
import { logSourceOf, type LifeSources } from './lifeSources';
import { successionNote } from './lifeSuccession';
import { useDragOrder } from './useDragOrder';
import type { LifeOutcome } from './useLife';

interface LifeMetricListProps {
  readonly metrics: readonly LifeMetric[];
  /** The area's values, its formulas' among them, for a formula's preview. */
  readonly values?: ReadonlyMap<string, LifeValue>;
  /** What formulas and log metrics read across the writer's areas; the area's own metrics only while it is read. */
  readonly sources?: Pick<LifeSources, 'metrics' | 'logs'>;
  readonly subAreas: readonly LifeSubArea[];
  /** The writer's scale presets, which a rating may follow. */
  readonly scales: readonly LifeScale[];
  /** The writer's life eras, which a metric's dates can follow. */
  readonly eras: readonly LifeEra[];
  readonly limit: number;
  readonly language: Language;
  readonly onCreate: (draft: LifeMetricDraft) => LifeOutcome;
  readonly onUpdate: (id: number, changes: Partial<LifeMetricDraft> & { archived?: boolean }) => LifeOutcome;
  readonly onReorder: (ids: number[]) => LifeOutcome;
  readonly onDelete: (id: number) => LifeOutcome;
  /** Redefines a metric as a new one that succeeds it. */
  readonly onSucceed: (id: number, draft: LifeMetricSuccessorDraft) => LifeOutcome;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * An area's metrics, grouped by sub-area (those without one first), each moved inside its group by dragging or with
 * the arrow keys on its handle; archived metrics keep their values and wait in their own list. A metric can be
 * redefined as a new one that succeeds it (a new scale, type or frequency); each row says what it succeeds or became.
 */
function LifeMetricList({
  metrics, values, sources = { metrics, logs: [] }, subAreas, scales, eras, limit, language, onCreate, onUpdate, onReorder, onDelete, onSucceed, onReport, theme, t,
}: LifeMetricListProps) {
  const quiet = useQuietMode();
  const [form, setForm] = useState<'add' | number | null>(null);
  const [redefining, setRedefining] = useState<number | null>(null);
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

  const redefine = async (metric: LifeMetric, draft: LifeMetricDraft, startsOn = ''): Promise<string | null> => {
    const { startsOn: _ignored, eraId: _era, ...definition } = draft;
    const outcome = await onSucceed(metric.id, { ...definition, startsOn, endsOn: null });
    if (outcome) return t(outcome);
    setRedefining(null);
    onReport(null, t('lifeRedefined', { name: draft.name }));
    return null;
  };

  const run = async (request: LifeOutcome, done: string) => onReport(await request, done);
  const formProps = { subAreas, scales, eras, metrics: sources.metrics, logs: sources.logs, values, language, t };
  const open = (id: number, toRedefine: boolean) => {
    setForm(toRedefine ? null : id);
    setRedefining(toRedefine ? id : null);
  };

  const row = (metric: LifeMetric, handle?: ReactNode) => {
    const dates = datesText(metric, language, t, eras.find((era) => era.id === metric.eraId)?.name ?? null);
    const succession = successionNote(metric, metrics, language, t);
    const fed = logSourceOf(metric, sources);
    const plan = lifePlanSummary(metric, language, t);
    return (
    <div className="life-metric">
      {handle}
      <div className="life-card-text">
        <p className="life-metric-name">{metric.name}</p>
        <p className="life-muted">{lifeMetricSummary(metric, language, t)}</p>
        {dates && <p className="life-muted">{dates}</p>}
        {succession && <p className="life-muted">{succession}</p>}
        {metric.type === 'formula' && metric.formula && <p className="life-muted life-formula-text">{t('lifeFormulaShown', { formula: formulaForDisplay(metric.formula, sources.metrics) })}</p>}
        {fed && <p className="life-muted">{t(fed.field ? 'lifeLogFeedShownSum' : 'lifeLogFeedShownCount', { log: fed.log, field: fed.field ?? '' })}</p>}
        {plan && <p className="life-muted privacy-text">{plan}</p>}
        {metric.rollup && <p className="life-muted">{t('lifeRollupSummary', { rollup: t(`lifeRollup_${metric.rollup}`).toLocaleLowerCase() })}</p>}
        {metric.helpText && <p className="life-muted privacy-text">{metric.helpText}</p>}
        {!quiet && metric.valueCount > 0 && <p className="life-muted">{pluralPhrase(t, 'lifeValueCount', metric.valueCount, language)}</p>}
      </div>
      <div className="life-card-actions">
        {!metric.archived && (
          <button type="button" className="life-icon-button" onClick={() => open(metric.id, false)} aria-label={t('lifeEditNamed', { name: metric.name })} title={t('lifeEdit')}>
            <span className="codicon codicon-edit" aria-hidden="true" />
          </button>
        )}
        {!metric.archived && metric.type !== 'formula' && (
          <button type="button" className="life-icon-button" onClick={() => open(metric.id, true)} aria-label={t('lifeRedefineNamed', { name: metric.name })} title={t('lifeRedefine')}>
            <span className="codicon codicon-versions" aria-hidden="true" />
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
  };

  const formFor = (metric: LifeMetric, handle: ReactNode) => {
    if (form === metric.id) return <LifeMetricForm metric={metric} {...formProps} onSubmit={(draft) => save(draft, metric)} onCancel={() => setForm(null)} />;
    if (redefining === metric.id) {
      return <LifeMetricForm metric={metric} redefine {...formProps} onSubmit={(draft, startsOn) => redefine(metric, draft, startsOn)} onCancel={() => setRedefining(null)} />;
    }
    return row(metric, handle);
  };

  return (
    <section className="life-section" aria-labelledby="life-metrics-title">
      <div className="life-section-header">
        <h2 id="life-metrics-title" className="life-section-title">{t('lifeMetrics')}</h2>
        {form === null && redefining === null && metrics.length < limit && (
          <button type="button" className="life-button life-button--primary" onClick={() => setForm('add')}>
            <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeMetricAddTitle')}
          </button>
        )}
      </div>
      {metrics.length >= limit && <p className="life-muted">{t('lifeMetricLimit', { limit })}</p>}
      {form === 'add' && <LifeMetricForm {...formProps} onSubmit={(draft) => save(draft)} onCancel={() => setForm(null)} />}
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
          render={formFor}
          editing={redefining ?? form}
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
