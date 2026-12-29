import { useId, type CSSProperties } from 'react';

import type { LifeArea, LifeEra, LifeEvent } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { boxOf, impactLabelKey, impactMark, impactTone, lanesOf, overlaps, placeOf, ticksOf, windowAt, type TimelineWindow } from './lifeTimeline';
import type { TimelineItem } from './useLifeTimeline';

/** A score drawn on the timeline: a period's first and last days and its score out of 10. */
export interface TimelineScore {
  readonly first: string;
  readonly last: string;
  readonly score: number;
}

interface LifeTimelineChartProps {
  readonly view: TimelineWindow;
  readonly eras: readonly LifeEra[];
  readonly events: readonly LifeEvent[];
  readonly items: readonly TimelineItem[];
  readonly scores: readonly TimelineScore[];
  readonly areas: readonly LifeArea[];
  readonly today: string;
  /** The event whose card is open. */
  readonly selected: number | null;
  readonly onSelect: (event: LifeEvent) => void;
  /** Zooms into the period a mark under the timeline names. */
  readonly onZoom: (view: TimelineWindow) => void;
  /** Quiet mode: the description leaves out how many things there are. */
  readonly quiet: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
}

const percent = (fraction: number) => `${(fraction * 100).toFixed(3)}%`;
const DAY_MS = 86_400_000;
const middleOf = (first: string, last: string) => new Date((Date.parse(`${first}T00:00:00Z`) + Date.parse(`${last}T00:00:00Z`)) / 2).toISOString().slice(0, 10);
/** Where the marks under a timeline zoom to: a decade or a year of the whole life, a year of a decade, a month of a year. */
const ZOOM_OF = { life: 'decade', decade: 'year', year: 'month' } as const;

/**
 * The life timeline drawn across a window (ADR 0029 › Life timeline, events and state spans): eras as bands, on rows of
 * their own when they overlap; the life score (or an area's) as a line; life events as marks whose shape says their
 * impact (▲ good, ▼ hard, ● neither), each a button that opens its card; log items as ticks; and under it, the
 * decades, years, months or days, each a button that zooms into it. The bands and the line are pictures, described in
 * one sentence; the page's list shows the same things as a table.
 */
function LifeTimelineChart({ view, eras, events, items, scores, areas, today, selected, onSelect, onZoom, quiet, language, t }: LifeTimelineChartProps) {
  const id = useId();
  const shownEras = eras.filter((era) => overlaps(view, era.startDate, era.endDate ?? today));
  const spans = shownEras.map((era) => ({ era, start: era.startDate, end: era.endDate }));
  const lanes = lanesOf(spans, today);
  const rows = Math.max(1, ...[...lanes.values()].map((lane) => lane + 1));
  const shownEvents = events.filter((event) => overlaps(view, event.date));
  const shownItems = items.filter(({ item }) => overlaps(view, item.occurredOn!, item.endedOn ?? item.occurredOn));
  const shownScores = scores.filter((score) => overlaps(view, score.first, score.last));
  const areaName = (areaId: number | null) => areas.find((area) => area.id === areaId)?.name ?? null;
  const points = shownScores.map((score) => `${(placeOf(view, middleOf(score.first, score.last)) * 1000).toFixed(1)},${(100 - score.score * 10).toFixed(1)}`);
  const zoomTo = view.zoom === 'month' ? null : ZOOM_OF[view.zoom];
  const ticks = ticksOf(view, language);
  const dayWidth = 1 / Math.round((Date.parse(`${view.end}T00:00:00Z`) - Date.parse(`${view.start}T00:00:00Z`)) / DAY_MS + 1);

  return (
    <div className="life-timeline" role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-summary`}>
      <span id={`${id}-label`} className="sr-only">{t('lifeTimelineDrawing')}</span>
      <p id={`${id}-summary`} className="sr-only">
        {quiet ? t('lifeTimelineSummaryQuiet') : t('lifeTimelineSummary', { eras: shownEras.length, events: shownEvents.length, items: shownItems.length })}
      </p>
      <div className="life-timeline-row">
        <span className="life-timeline-lane-name" aria-hidden="true">{t('lifeTimelineLaneEras')}</span>
        <div className="life-timeline-lane life-timeline-eras privacy-text" style={{ height: `${rows * 1.75}rem` }} aria-hidden="true">
          {spans.map((span) => {
            const { era } = span;
            const box = boxOf(view, era.startDate, era.endDate, today);
            if (!box) return null;
            const lane = lanes.get(span) ?? 0;
            const label = [
              era.emoji,
              era.name,
              era.state ? `· ${era.state}` : null,
              era.rating != null ? `· ${t('lifeEraRatingOutOf', { rating: era.rating })}` : null,
            ].filter(Boolean).join(' ');
            return (
              <span
                key={era.id}
                className={`life-timeline-band${era.state ? ' life-timeline-band--state' : ''}`}
                style={{ left: percent(box.left), width: percent(box.width), top: `${lane * 1.75}rem`, ...(era.color ? { '--band': era.color } : {}) } as CSSProperties}
                title={label}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>
      <div className="life-timeline-row">
        <span className="life-timeline-lane-name" aria-hidden="true">{t('lifeTimelineLaneScore')}</span>
        <div className="life-timeline-lane life-timeline-scores privacy-text" aria-hidden="true">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
            <line x1={0} x2={1000} y1={50} y2={50} className="life-chart-gridline" vectorEffect="non-scaling-stroke" />
            {points.length > 1 && <polyline points={points.join(' ')} className="life-chart-line life-series-0" vectorEffect="non-scaling-stroke" />}
          </svg>
          {points.length === 1 && <span className="life-chart-marker life-series-0" style={{ left: percent(placeOf(view, middleOf(shownScores[0]!.first, shownScores[0]!.last))), top: percent(1 - shownScores[0]!.score / 10) }} />}
        </div>
      </div>
      <div className="life-timeline-row">
        <span className="life-timeline-lane-name" aria-hidden="true">{t('lifeTimelineLaneEvents')}</span>
        <div className="life-timeline-lane life-timeline-events">
          {shownEvents.map((event) => {
            const area = areaName(event.areaId);
            const label = t('lifeTimelineEventLabel', {
              day: formatLifeDay(event.date, language),
              title: event.title?.trim() || t('lifeEventUntitled'),
              impact: t(impactLabelKey(event.impact)),
              area: area ?? t('lifeEventNoArea'),
            });
            return (
              <button
                key={event.id}
                type="button"
                className={`life-timeline-event life-timeline-event--${impactTone(event.impact)}`}
                style={{ left: percent(placeOf(view, event.date) + dayWidth / 2) }}
                aria-label={label}
                aria-pressed={selected === event.id}
                title={label}
                onClick={() => onSelect(event)}
              >
                <span aria-hidden="true">{impactMark(event.impact)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="life-timeline-row">
        <span className="life-timeline-lane-name" aria-hidden="true">{t('lifeTimelineLaneItems')}</span>
        <div className="life-timeline-lane life-timeline-items privacy-text" aria-hidden="true">
          {shownItems.map(({ item, log }) => {
            const box = boxOf(view, item.occurredOn!, item.endedOn ?? item.occurredOn, today)!;
            return (
              <span
                key={item.id}
                className="life-timeline-item"
                style={{ left: percent(box.left), width: `max(2px, ${percent(box.width)})` }}
                title={`${log.icon ?? ''} ${item.title} · ${formatLifeDay(item.occurredOn!, language)}`.trim()}
              />
            );
          })}
        </div>
      </div>
      <ol className="life-timeline-ticks">
        {ticks.map((tick) => (
          <li key={tick.day} className={tick.weekStart ? 'life-timeline-week-start' : undefined} style={{ left: percent(placeOf(view, tick.day)) }}>
            {zoomTo ? (
              <button type="button" className="life-timeline-tick" onClick={() => onZoom(windowAt(zoomTo, tick.day))} aria-label={t('lifeTimelineZoomInto', { period: tick.label })}>
                {tick.label}
              </button>
            ) : <span aria-hidden="true">{tick.label}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default LifeTimelineChart;
