import { useId, useState, type FormEvent } from 'react';

import type { LifeArea, LifeLog, LifeMetric, LifeWidget, LifeWidgetChart, LifeWidgetDraft, LifeWidgetKind, LifeWidgetSpan } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { hasChart, hasSpan, LIFE_WIDGET_CHARTS, LIFE_WIDGET_KINDS, LIFE_WIDGET_SPANS, showsMetric, widgetMetrics } from './lifeWidgets';

interface LifeWidgetFormProps {
  /** The widget changed; none to add one. */
  readonly widget?: LifeWidget;
  readonly areas: readonly LifeArea[];
  /** Every metric of the writer's; those a widget can show are offered. */
  readonly metrics: readonly LifeMetric[];
  readonly logs: readonly LifeLog[];
  /** Saves the widget; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeWidgetDraft) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/**
 * Adds a widget to a dashboard or changes one (ADR 0029 › Area scores and dashboards): what it shows, and by its kind
 * the metric or log, the chart and the periods. Only what the kind reads is asked for, and a heatmap is offered for a
 * metric tracked quarterly or more often.
 */
function LifeWidgetForm({ widget, areas, metrics, logs, onSubmit, onCancel, t }: LifeWidgetFormProps) {
  const id = useId();
  const [kind, setKind] = useState<LifeWidgetKind>(widget?.kind ?? 'metric');
  const [metricId, setMetricId] = useState(widget?.metricId ? String(widget.metricId) : '');
  const [logId, setLogId] = useState(widget?.logId ? String(widget.logId) : '');
  const [chart, setChart] = useState<LifeWidgetChart>(widget?.chart ?? 'line');
  const [span, setSpan] = useState<LifeWidgetSpan>(widget?.span ?? (kind === 'wheel' ? 'year' : 'month'));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const chosen = metrics.find((metric) => String(metric.id) === metricId);
  const offered = widgetMetrics(metrics, null).filter((metric) => areas.some((area) => area.id === metric.areaId && !area.archived));
  const heatmapFits = !chosen || chosen.frequency !== 'year';
  const calendarFits = !chosen || chosen.frequency === 'day';
  const charts = kind === 'metric'
    ? LIFE_WIDGET_CHARTS.filter((each) => each !== 'stacked' && (heatmapFits || each !== 'heatmap') && (calendarFits || each !== 'calendar'))
    : LIFE_WIDGET_CHARTS.filter((each) => each !== 'calendar');
  const tracked = logs.filter((log) => !log.archived);
  const errorId = `${id}-error`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (showsMetric(kind) && !metricId) {
      setError(t('lifeWidgetMetricRequired'));
      return;
    }
    if (kind === 'log' && !logId) {
      setError(t('lifeWidgetLogRequired'));
      return;
    }
    const draft: LifeWidgetDraft = {
      kind,
      metricId: showsMetric(kind) ? Number(metricId) : null,
      logId: kind === 'log' ? Number(logId) : null,
      chart: hasChart(kind) ? (charts.includes(chart) ? chart : 'line') : null,
      span: hasSpan(kind) ? span : null,
    };
    setSaving(true);
    setError('');
    const problem = await onSubmit(draft);
    setSaving(false);
    if (problem) setError(problem);
  };

  const areaName = (areaId: number) => areas.find((area) => area.id === areaId)?.name ?? '';
  const byArea = (items: readonly { id: number; areaId: number; name: string }[]) => areas
    .map((area) => ({ area, items: items.filter((item) => item.areaId === area.id) }))
    .filter((group) => group.items.length > 0);

  return (
    <form className="life-form life-widget-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{widget ? t('lifeWidgetEditTitle') : t('lifeWidgetAddTitle')}</legend>
        <div className="life-form-grid">
          <label className="life-field" htmlFor={`${id}-kind`}>
            <span>{t('lifeWidgetKind')}</span>
            <select id={`${id}-kind`} className="life-input" value={kind} onChange={(event) => setKind(event.target.value as LifeWidgetKind)}>
              {LIFE_WIDGET_KINDS.map((each) => <option key={each} value={each}>{t(`lifeWidgetKind_${each}`)}</option>)}
            </select>
          </label>
          {showsMetric(kind) && (
            <label className="life-field life-field--wide" htmlFor={`${id}-metric`}>
              <span>{t('lifeWidgetMetric')}</span>
              <select
                id={`${id}-metric`}
                className="life-input"
                value={metricId}
                aria-invalid={error && !metricId ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => setMetricId(event.target.value)}
              >
                <option value="">{t('lifeWidgetChoose')}</option>
                {byArea(offered).map(({ area, items }) => (
                  <optgroup key={area.id} label={area.name}>
                    {items.map((metric) => <option key={metric.id} value={metric.id}>{metric.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          {kind === 'log' && (
            <label className="life-field life-field--wide" htmlFor={`${id}-log`}>
              <span>{t('lifeWidgetLog')}</span>
              <select
                id={`${id}-log`}
                className="life-input"
                value={logId}
                aria-invalid={error && !logId ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => setLogId(event.target.value)}
              >
                <option value="">{t('lifeWidgetChoose')}</option>
                {tracked.map((log) => <option key={log.id} value={log.id}>{`${areaName(log.areaId)} › ${log.name}`}</option>)}
              </select>
            </label>
          )}
          {hasChart(kind) && (
            <label className="life-field" htmlFor={`${id}-chart`}>
              <span>{t('lifeWidgetChart')}</span>
              <select id={`${id}-chart`} className="life-input" value={charts.includes(chart) ? chart : 'line'} onChange={(event) => setChart(event.target.value as LifeWidgetChart)}>
                {charts.map((each) => <option key={each} value={each}>{t(`lifeWidgetChart_${each}`)}</option>)}
              </select>
            </label>
          )}
          {hasSpan(kind) && (
            <label className="life-field" htmlFor={`${id}-span`}>
              <span>{t('lifeScoresSpan')}</span>
              <select id={`${id}-span`} className="life-input" value={span} onChange={(event) => setSpan(event.target.value as LifeWidgetSpan)}>
                {LIFE_WIDGET_SPANS.map((each) => <option key={each} value={each}>{t(`lifeScoresSpans_${each}`)}</option>)}
              </select>
            </label>
          )}
        </div>
        <p className="life-muted">{t(`lifeWidgetKindHelp_${kind}`)}</p>
        {error && <p id={errorId} className="life-error" role="alert">{error}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{widget ? t('save') : t('lifeWidgetAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeWidgetForm;
