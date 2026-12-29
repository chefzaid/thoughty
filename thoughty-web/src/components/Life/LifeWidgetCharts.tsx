import { Link } from 'react-router-dom';

import type { LifeMetric, LifeWidget } from '../../services/api';
import { getLifeAreaPath, getLifeScoresPath } from '../../types/navigation';
import { useWritersCalendar } from '../WritersCalendar/writersCalendarContext';
import { areaChartContext, withMarkers } from './lifeChartContext';
import { metricCalendar } from './lifeCalendarChart';
import LifeCalendarChart from './LifeCalendarChart';
import { metricChart } from './lifeCharts';
import { periodOfDay, shiftPeriod } from './lifeSequence';
import { lifeMetricStats } from './lifeStats';
import { averageText, lifePeriodText, scoreText } from './lifeStatsFormat';
import LifeHeatTable from './LifeHeatTable';
import LifePieChart from './LifePieChart';
import { metricHeat, metricPie, scoresChart, scoresHeat, scoresPie, scoresStackedChart, wheelData } from './lifeScoreCharts';
import { periodBefore } from './lifeAreaScores';
import LifeTrendChart from './LifeTrendChart';
import LifeWheel from './LifeWheel';
import type { LifeWidgetContext } from './lifeWidgetContext';
import { SCORES_WIDGET_PERIODS } from './lifeWidgets';

interface WidgetProps {
  readonly widget: LifeWidget;
  /** The id of the widget's title, which names its chart. */
  readonly titleId: string;
  readonly context: LifeWidgetContext;
}

/** How many periods back the same period a year earlier is, for the frequencies that have one. */
const YEAR_BACK: Partial<Record<LifeMetric['frequency'], number>> = { month: 12, quarter: 4, year: 1 };

function Muted({ text }: Readonly<{ text: string }>) {
  return <p className="life-muted">{text}</p>;
}

/** The metric a widget shows, its area, and its scores worked out from the values read; null once it is gone. */
function metricSeries(widget: LifeWidget, context: LifeWidgetContext) {
  const metric = context.metrics.find((each) => each.id === widget.metricId);
  const area = metric && context.areas.find((each) => each.id === metric.areaId);
  if (!metric || !area) return null;
  const own = context.metrics.filter((each) => each.areaId === area.id);
  return { metric, area, series: lifeMetricStats(area, metric, own, context.values, context.today).current };
}

/** A metric's values as lines, bars, pie, heatmap or daily calendar, each with its table; lines and bars with eras and events behind. */
export function MetricWidget({ widget, titleId, context }: WidgetProps) {
  const { words, language, t } = context;
  const { weekStart } = useWritersCalendar().calendar;
  if (!context.valuesReady) return <Muted text={t('lifeLoading')} />;
  const found = metricSeries(widget, context);
  if (!found) return <Muted text={t('lifeWidgetGone')} />;
  if (widget.chart === 'heatmap') {
    const heat = metricHeat(found.series, words, language, t);
    return heat ? <LifeHeatTable data={heat} labelledBy={titleId} t={t} /> : <Muted text={t('lifeScoresNoValues')} />;
  }
  if (widget.chart === 'calendar') {
    const calendar = metricCalendar(found.series, words, context.today, weekStart, language, t);
    return calendar ? <LifeCalendarChart data={calendar} labelledBy={titleId} t={t} /> : <Muted text={t('lifeScoresNoValues')} />;
  }
  if (widget.chart === 'pie') {
    const pie = metricPie(found.series, words, language, t);
    return pie ? <LifePieChart data={pie} labelledBy={titleId} t={t} /> : <Muted text={t('lifeScoresNoValues')} />;
  }
  const chart = metricChart(found.series, words, language, t);
  if (!chart) return <Muted text={t('lifeScoresNoValues')} />;
  // The area's state spans, the eras of no area, its life events and the markers typed beside the values, as on its page
  const behind = withMarkers(areaChartContext(found.area.id, context.eras, context.events ?? [], context.today, t), found.metric, context.values.values(), t);
  return <LifeTrendChart data={chart} kind={widget.chart === 'bar' ? 'bar' : 'line'} labelledBy={titleId} context={behind} language={language} t={t} />;
}

/** A metric's latest value (a net worth, say), when it was recorded, and how it changed since the same period a year earlier. */
export function LatestWidget({ widget, context }: Omit<WidgetProps, 'titleId'>) {
  const { words, language, t } = context;
  if (!context.valuesReady) return <Muted text={t('lifeLoading')} />;
  const found = metricSeries(widget, context);
  if (!found) return <Muted text={t('lifeWidgetGone')} />;
  const { metric, area, series } = found;
  const latest = [...series.points].reverse().find((point) => point.value !== null);
  if (!latest || latest.value === null) return <Muted text={t('lifeScoresNoValues')} />;
  const back = YEAR_BACK[metric.frequency];
  const earlierPeriod = back ? shiftPeriod(metric.frequency, latest.period, -back) : null;
  const earlier = earlierPeriod ? series.points.find((point) => point.period === earlierPeriod)?.value ?? null : null;
  // A value of a scale in its words (5 · Excellent, Yes), any other number grouped as the reader writes it (112,300 €)
  const onScale = ['rating', 'boolean', 'frequency', 'trend'].includes(metric.type) && Number.isInteger(latest.value);
  const text = (value: number) => (onScale ? scoreText(metric, value, words, language, t) : averageText(metric, value, words, language, t));
  const change = earlier === null ? null : latest.value - earlier;
  let changeText: string | null = null;
  if (change !== null) changeText = `${change > 0 ? '+' : ''}${change < 0 ? '−' : ''}${averageText({ ...metric, type: 'number', labels: [] }, Math.abs(change), words, language, t)}`;
  return (
    <div className="life-widget-latest">
      <p className="life-widget-figure privacy-text">{text(latest.value)}</p>
      <p className="life-muted">{lifePeriodText(metric.frequency, latest.period, language, t)}</p>
      {changeText && earlierPeriod && (
        <p className="privacy-text">{t('lifeWidgetChangeSince', { change: changeText, period: lifePeriodText(metric.frequency, earlierPeriod, language, t) })}</p>
      )}
      <Link className="life-link" to={getLifeAreaPath(area.id)}>{t('lifeWidgetOpenArea', { name: area.name })}</Link>
    </div>
  );
}

/** The life score and each area's over the last periods of the widget's span, as lines, bars or a heatmap. */
export function ScoresWidget({ widget, titleId, context }: WidgetProps) {
  const { language, t } = context;
  if (!context.scores.ready) return <Muted text={context.scores.failed ? t('lifeLoadFailed') : t('lifeLoading')} />;
  if (!context.scores.scored) return <Muted text={t('lifeAreaScoresEmpty')} />;
  const span = widget.span ?? 'month';
  const board = context.scores.boardOf(span);
  const periods = board.periods.slice(-Math.min(board.periods.length, SCORES_WIDGET_PERIODS[span]));
  const title = t(`lifeScoresBy_${span}`);
  const latestPeriod = periods.at(-1) ?? null;
  const pie = latestPeriod && widget.chart === 'pie' ? scoresPie(board, latestPeriod, title, language, t) : null;
  return (
    <>
      {periods.length === 0 && <Muted text={t('lifeScoresNoneYet')} />}
      {periods.length > 0 && widget.chart === 'heatmap' && <LifeHeatTable data={scoresHeat(board, periods, title, language, t)} labelledBy={titleId} t={t} />}
      {periods.length > 0 && widget.chart === 'pie' && (pie ? <LifePieChart data={pie} labelledBy={titleId} t={t} /> : <Muted text={t('lifeScoresNoValues')} />)}
      {periods.length > 0 && widget.chart === 'stacked' && (
        <LifeTrendChart data={scoresStackedChart(board, periods, title, language, t)} kind="stacked" labelledBy={titleId} t={t} />
      )}
      {periods.length > 0 && widget.chart !== 'heatmap' && widget.chart !== 'pie' && widget.chart !== 'stacked' && (
        <LifeTrendChart data={scoresChart(board, periods, title, language, t)} kind={widget.chart === 'bar' ? 'bar' : 'line'} labelledBy={titleId} t={t} />
      )}
      <Link className="life-link" to={getLifeScoresPath()}>{t('lifeAreaScoresOpen')}</Link>
    </>
  );
}

/** The wheel of life of the current period of the widget's span (or the latest with a score), beside the one before. */
export function WheelWidget({ widget, titleId, context }: WidgetProps) {
  const { language, t } = context;
  if (!context.scores.ready) return <Muted text={context.scores.failed ? t('lifeLoadFailed') : t('lifeLoading')} />;
  if (!context.scores.scored) return <Muted text={t('lifeAreaScoresEmpty')} />;
  const span = widget.span ?? 'year';
  const board = context.scores.boardOf(span);
  const current = periodOfDay(span, context.today);
  const scored = [...board.life.keys()].sort();
  const period = board.life.has(current) ? current : scored.at(-1);
  if (!period) return <Muted text={t('lifeScoresNoneYet')} />;
  const before = periodBefore(span, period);
  return (
    <>
      <LifeWheel data={wheelData(board, period, board.life.has(before) ? before : null, language, t)} labelledBy={titleId} t={t} />
      <Link className="life-link" to={getLifeScoresPath()}>{t('lifeAreaScoresOpen')}</Link>
    </>
  );
}
