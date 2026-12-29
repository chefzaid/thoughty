import { useId, type HTMLAttributes, type ReactNode } from 'react';

import type { LifeWidget } from '../../services/api';
import { ActivityWidget, GoalsWidget, HabitsWidget, LogWidget, MoodsWidget, TagsWidget } from './LifeWidgetLists';
import { LatestWidget, MetricWidget, ScoresWidget, WheelWidget } from './LifeWidgetCharts';
import { EventsWidget } from './LifeWidgetEvents';
import LifeReorderHandle from './LifeReorder';
import type { LifeWidgetContext } from './lifeWidgetContext';
import { showsMetric, widgetTitle } from './lifeWidgets';

interface LifeDashboardWidgetProps {
  readonly widget: LifeWidget;
  readonly context: LifeWidgetContext;
  /** While the dashboard is being arranged: the handle, the buttons, and the drag and drop props of its place. */
  readonly editing: {
    readonly index: number;
    readonly count: number;
    readonly onMove: (from: number, to: number) => void;
    readonly onEdit: () => void;
    readonly onRemove: () => void;
    readonly drag: HTMLAttributes<HTMLElement>;
  } | null;
  /** Shown instead of what the widget shows: its form, while it is being changed. */
  readonly replacement?: ReactNode;
}

/** What a widget shows, by its kind. */
function WidgetBody({ widget, titleId, context }: Readonly<{ widget: LifeWidget; titleId: string; context: LifeWidgetContext }>) {
  switch (widget.kind) {
    case 'metric':
      return <MetricWidget widget={widget} titleId={titleId} context={context} />;
    case 'latest':
      return <LatestWidget widget={widget} context={context} />;
    case 'scores':
      return <ScoresWidget widget={widget} titleId={titleId} context={context} />;
    case 'wheel':
      return <WheelWidget widget={widget} titleId={titleId} context={context} />;
    case 'log':
      return <LogWidget widget={widget} context={context} />;
    case 'goals':
      return <GoalsWidget context={context} />;
    case 'habits':
      return <HabitsWidget context={context} />;
    case 'activity':
      return <ActivityWidget titleId={titleId} context={context} />;
    case 'tags':
      return <TagsWidget context={context} />;
    case 'events':
      return <EventsWidget context={context} />;
    default:
      return <MoodsWidget titleId={titleId} context={context} />;
  }
}

/**
 * One widget of a dashboard (ADR 0029 › Area scores and dashboards): its title, which names its chart, and what it
 * shows. While the dashboard is being arranged it can be dragged, or moved with the arrow keys on its handle, changed
 * and taken off.
 */
function LifeDashboardWidget({ widget, context, editing, replacement }: LifeDashboardWidgetProps) {
  const id = useId();
  const { t } = context;
  const titleId = `${id}-title`;
  const title = widgetTitle(widget, context.metrics, context.logs, t);
  const metric = showsMetric(widget.kind) ? context.metrics.find((each) => each.id === widget.metricId) : undefined;
  const areaName = metric ? context.areas.find((area) => area.id === metric.areaId)?.name : undefined;
  return (
    <section className={`life-widget life-widget--${widget.kind}`} aria-labelledby={titleId} {...(editing?.drag ?? {})}>
      <div className="life-widget-header">
        {editing && <LifeReorderHandle name={title} index={editing.index} count={editing.count} onMove={editing.onMove} t={t} />}
        <div className="life-widget-heading">
          <h3 id={titleId} className="life-widget-title">{title}</h3>
          {areaName && <p className="life-muted">{areaName}</p>}
        </div>
        {editing && (
          <div className="life-card-actions">
            <button type="button" className="life-icon-button" onClick={editing.onEdit} aria-label={t('lifeWidgetEditNamed', { name: title })} title={t('lifeEdit')}>
              <span className="codicon codicon-edit" aria-hidden="true" />
            </button>
            <button type="button" className="life-icon-button life-danger" onClick={editing.onRemove} aria-label={t('lifeWidgetRemoveNamed', { name: title })} title={t('lifeWidgetRemove')}>
              <span className="codicon codicon-close" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      {replacement ?? (context.hiddenWidgetIds.has(widget.id)
        ? <p className="life-muted">{t('lifeWidgetSensitiveHidden')}</p>
        : <WidgetBody widget={widget} titleId={titleId} context={context} />)}
    </section>
  );
}

export default LifeDashboardWidget;
