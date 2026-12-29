import { useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import PageHeader from '../PageHeader/PageHeader';
import type { LifeDashboard, LifeMetric, LifeWidget, LifeWidgetDraft } from '../../services/api';
import { getPathForView } from '../../types';
import { getLifeScoresPath } from '../../types/navigation';
import { resolveLanguage } from '../../utils/language';
import { LifeDashboardNameForm, LifeDashboardOrder } from './LifeDashboardManager';
import LifeDashboardTabs from './LifeDashboardTabs';
import LifeDashboardWidget from './LifeDashboardWidget';
import { moveItem } from './lifeOrder';
import type { LifePageProps } from './LifeOverviewPage';
import { LifeReorderHelp } from './LifeReorder';
import LifeWidgetForm from './LifeWidgetForm';
import { STARTER_WIDGETS, widgetTitle } from './lifeWidgets';
import { useDragOrder } from './useDragOrder';
import { useLifeDashboardActions, useLifeDashboards } from './useLifeDashboards';
import { useHabitCheck } from './useLifeGoals';
import { useLifeWidgetContext } from './useLifeWidgetContext';
import './Life.css';
import './LifeGoals.css';
import './LifeScores.css';
import './LifeDashboard.css';

type Form = 'add' | 'rename' | 'widget' | { readonly widget: number } | null;
type PendingDelete = { readonly dashboard: LifeDashboard } | { readonly widget: LifeWidget; readonly title: string } | null;

const NO_WIDGETS: readonly LifeWidget[] = [];

/**
 * `/life/dashboard` (ADR 0029 › Area scores and dashboards): the writer's dashboards as tabs, each a grid of widgets
 * (a metric's trend or latest value, the area and life scores, the wheel of life, a log's latest items, the goals, the
 * habits, and the journal's activity and moods), worked out from the values the areas' pages read. **Arrange** adds,
 * changes, moves (dragged, or with the arrow keys on their handle) and removes widgets, and renames, orders and deletes
 * dashboards. A writer without one starts from an overview of the usual widgets, or from an empty one.
 */
function LifeDashboardPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const id = useId();
  const dashboards = useLifeDashboards();
  const actions = useLifeDashboardActions();
  const check = useHabitCheck();
  const [chosen, setChosen] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Form>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const titleRef = useRef<HTMLHeadingElement>(null);
  const list = dashboards.data?.dashboards ?? [];
  const current = list.find((dashboard) => dashboard.id === chosen) ?? list[0];
  const widgets = current?.widgets ?? NO_WIDGETS;
  const isFull = dashboards.data !== undefined && list.length >= dashboards.data.limit;
  const widgetsFull = dashboards.data !== undefined && widgets.length >= dashboards.data.widgetLimit;
  const report = (outcome: string | null, done: string) => {
    setError(outcome ? t(outcome) : '');
    setStatus(outcome ? '' : done);
  };
  const onCheck = (metric: LifeMetric, period: string, done: boolean) => {
    void check(metric, period, done).then((outcome) => report(outcome, t(done ? 'lifeHabitChecked' : 'lifeHabitUnchecked', { name: metric.name })));
  };
  const context = useLifeWidgetContext(widgets, language, onCheck, t);
  const moveWidget = (from: number, to: number) => {
    if (!current) return;
    const ids = moveItem(widgets.map((widget) => widget.id), from, to);
    void actions.reorderWidgets(current.id, ids).then((outcome) => report(outcome, t('lifeWidgetMoved', { name: widgetTitle(widgets[from]!, context.metrics, context.logs, t), position: to + 1 })));
  };
  const drag = useDragOrder(moveWidget);

  const create = async (name: string, starter: readonly LifeWidgetDraft[] = []): Promise<string | null> => {
    const created = await actions.create(name, [...starter]);
    if ('error' in created) return t(created.error);
    setChosen(created.id);
    setForm(null);
    report(null, t('lifeDashboardAdded', { name }));
    return null;
  };
  const rename = async (name: string): Promise<string | null> => {
    if (!current) return null;
    const outcome = await actions.rename(current.id, name);
    if (outcome) return t(outcome);
    setForm(null);
    report(null, t('lifeDashboardRenamed', { name }));
    return null;
  };
  const saveWidget = async (draft: LifeWidgetDraft, widget?: LifeWidget): Promise<string | null> => {
    if (!current) return null;
    const outcome = widget ? await actions.updateWidget(widget.id, draft) : await actions.addWidget(current.id, draft);
    if (outcome) return t(outcome);
    setForm(null);
    report(null, t(widget ? 'lifeWidgetSaved' : 'lifeWidgetAdded'));
    return null;
  };
  const confirmDelete = async () => {
    const pending = pendingDelete;
    setPendingDelete(null);
    if (!pending) return;
    if ('dashboard' in pending) {
      setChosen(null);
      report(await actions.remove(pending.dashboard.id), t('lifeDashboardDeleted', { name: pending.dashboard.name }));
    } else {
      report(await actions.removeWidget(pending.widget.id), t('lifeWidgetRemoved', { name: pending.title }));
    }
    titleRef.current?.focus();
  };
  const widgetForm = (widget?: LifeWidget) => (
    <LifeWidgetForm
      widget={widget}
      areas={context.areas}
      metrics={context.metrics}
      logs={context.logs}
      onSubmit={(draft) => saveWidget(draft, widget)}
      onCancel={() => setForm(null)}
      t={t}
    />
  );
  const tabId = (dashboardId: number) => `${id}-tab-${dashboardId}`;

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeDashboardsTitle')}
        subtitle={t('lifeDashboardsIntro')}
        theme={theme}
        titleRef={titleRef}
        back={{ label: t('lifeAllAreas'), onClick: () => void navigate(getPathForView('life')) }}
        actions={dashboards.isSuccess && (
          <>
            <Link className="life-button" to={getLifeScoresPath()}>
              <span className="codicon codicon-graph-line" aria-hidden="true" /> {t('lifeAreaScoresOpen')}
            </Link>
            {list.length > 0 && (
              <button type="button" className="life-button" aria-pressed={editing} onClick={() => { setEditing((on) => !on); setForm(null); }}>
                <span className="codicon codicon-layout" aria-hidden="true" /> {t(editing ? 'lifeDashboardsDone' : 'lifeDashboardsArrange')}
              </button>
            )}
            {!isFull && list.length > 0 && form === null && (
              <button type="button" className="life-button life-button--primary" onClick={() => setForm('add')}>
                <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeDashboardAdd')}
              </button>
            )}
          </>
        )}
      />
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
      {error && <p className="life-error" role="alert">{error}</p>}
      {dashboards.isPending && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {dashboards.isError && (
        <div className="life-error" role="alert">
          <p>{t('lifeLoadFailed')}</p>
          <button type="button" className="life-button" onClick={() => void dashboards.refetch()}>{t('lifeRetry')}</button>
        </div>
      )}
      {form === 'add' && <LifeDashboardNameForm onSubmit={(name) => create(name)} onCancel={() => setForm(null)} t={t} />}

      {dashboards.isSuccess && list.length === 0 && form === null && (
        <section className="life-section life-dashboard-empty" aria-labelledby={`${id}-empty`}>
          <h2 id={`${id}-empty`} className="life-section-title">{t('lifeDashboardsEmptyTitle')}</h2>
          <p className="life-muted">{t('lifeDashboardsEmpty')}</p>
          <div className="life-form-actions">
            <button type="button" className="life-button life-button--primary" onClick={() => void create(t('lifeDashboardStarterName'), STARTER_WIDGETS)}>
              <span className="codicon codicon-dashboard" aria-hidden="true" /> {t('lifeDashboardStart')}
            </button>
            <button type="button" className="life-button" onClick={() => setForm('add')}>{t('lifeDashboardStartEmpty')}</button>
          </div>
        </section>
      )}

      {current && (
        <>
          {list.length > 1 && <LifeDashboardTabs dashboards={list} selected={current.id} onSelect={setChosen} panelId={`${id}-panel`} tabId={tabId} t={t} />}
          <div id={`${id}-panel`} className="life-dashboard" {...(list.length > 1 ? { role: 'tabpanel', 'aria-labelledby': tabId(current.id) } : {})}>
            <h2 className={list.length > 1 ? 'sr-only' : 'life-section-title'}>{current.name}</h2>
            {editing && (
              <div className="life-dashboard-tools">
                <LifeReorderHelp t={t} />
                {form === 'rename'
                  ? <LifeDashboardNameForm dashboard={current} onSubmit={rename} onCancel={() => setForm(null)} t={t} />
                  : (
                    <div className="life-form-actions">
                      {!widgetsFull && form !== 'widget' && (
                        <button type="button" className="life-button life-button--primary" onClick={() => setForm('widget')}>
                          <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeWidgetAdd')}
                        </button>
                      )}
                      <button type="button" className="life-button" onClick={() => setForm('rename')}>{t('lifeDashboardRename')}</button>
                      <button type="button" className="life-button life-danger" onClick={() => setPendingDelete({ dashboard: current })}>{t('lifeDashboardDelete')}</button>
                    </div>
                  )}
                {widgetsFull && <p className="life-muted">{t('lifeWidgetLimit', { limit: dashboards.data?.widgetLimit ?? 0 })}</p>}
                {form === 'widget' && widgetForm()}
                <LifeDashboardOrder dashboards={list} onReorder={(ids) => void actions.reorder(ids).then((outcome) => report(outcome, t('lifeDashboardsReordered')))} t={t} />
              </div>
            )}
            {(editing ? widgets : widgets.filter((widget) => !context.hiddenWidgetIds.has(widget.id))).length === 0
              ? <p className="life-muted">{t('lifeDashboardNoWidgets')}</p>
              : (
                <div className="life-dashboard-grid">
                  {widgets.map((widget, index) => {
                    if (!editing && context.hiddenWidgetIds.has(widget.id)) return null;
                    const title = widgetTitle(widget, context.metrics, context.logs, t);
                    const changing = typeof form === 'object' && form !== null && form.widget === widget.id;
                    return (
                      <LifeDashboardWidget
                        key={widget.id}
                        widget={widget}
                        context={context}
                        replacement={changing ? widgetForm(widget) : undefined}
                        editing={editing ? {
                          index,
                          count: widgets.length,
                          onMove: moveWidget,
                          onEdit: () => setForm({ widget: widget.id }),
                          onRemove: () => setPendingDelete({ widget, title }),
                          drag: drag(index),
                        } : null}
                      />
                    );
                  })}
                </div>
              )}
          </div>
        </>
      )}

      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title={pendingDelete && 'dashboard' in pendingDelete ? t('lifeDashboardDeleteTitle') : t('lifeWidgetRemoveTitle')}
        message={pendingDelete && 'dashboard' in pendingDelete
          ? t('lifeDashboardDeleteMessage', { name: pendingDelete.dashboard.name })
          : t('lifeWidgetRemoveMessage', { name: pendingDelete?.title ?? '' })}
        theme={theme}
        t={t}
      />
    </div>
  );
}

export default LifeDashboardPage;
