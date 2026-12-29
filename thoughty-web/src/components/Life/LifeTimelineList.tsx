import type { LifeArea, LifeEra, LifeEvent } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { scoreFormat } from './lifeScoreCharts';
import { LifeTableScroll } from './LifeScoreTables';
import { impactLabelKey, impactMark, overlaps, type TimelineWindow } from './lifeTimeline';
import type { TimelineScore } from './LifeTimelineChart';
import type { TimelineItem } from './useLifeTimeline';

interface LifeTimelineListProps {
  readonly view: TimelineWindow;
  readonly eras: readonly LifeEra[];
  readonly events: readonly LifeEvent[];
  readonly items: readonly TimelineItem[];
  readonly scores: readonly (TimelineScore & { readonly label: string })[];
  readonly areas: readonly LifeArea[];
  readonly today: string;
  readonly onSelect: (event: LifeEvent) => void;
  readonly language: Language;
  readonly t: TranslationFunction;
}

interface Row {
  readonly key: string;
  readonly start: string;
  readonly when: string;
  readonly kind: string;
  readonly what: string;
  readonly area: string;
  readonly impact: string;
  readonly event?: LifeEvent;
}

/**
 * The same things as the timeline's drawing, as a table read in date order: each era (and the state it is), life event
 * (with a button that opens its card) and log item in the window, and the scores of its periods below. For readers who
 * do not see the drawing, or prefer a list.
 */
function LifeTimelineList({ view, eras, events, items, scores, areas, today, onSelect, language, t }: LifeTimelineListProps) {
  const day = (value: string) => formatLifeDay(value, language);
  const areaName = (areaId: number | null | undefined) => areas.find((area) => area.id === areaId)?.name ?? '';
  const spanText = (start: string, end: string | null) => (end === null ? t('lifeTimelineSince', { start: day(start) }) : t('lifeTimelineFromTo', { start: day(start), end: day(end) }));
  const rows: Row[] = [
    ...eras.filter((era) => overlaps(view, era.startDate, era.endDate ?? today)).map((era) => ({
      key: `era-${era.id}`,
      start: era.startDate,
      when: spanText(era.startDate, era.endDate),
      kind: t(era.state ? 'lifeTimelineKindState' : 'lifeTimelineKindEra'),
      what: [
        era.emoji,
        era.name,
        era.state ? `· ${era.state}` : null,
        era.rating != null ? `· ${t('lifeEraRatingOutOf', { rating: era.rating })}` : null,
      ].filter(Boolean).join(' '),
      area: areaName(era.areaId),
      impact: '',
    })),
    ...events.filter((event) => overlaps(view, event.date)).map((event) => ({
      key: `event-${event.id}`,
      start: event.date,
      when: day(event.date),
      kind: t('lifeTimelineKindEvent'),
      what: event.title?.trim() || t('lifeEventUntitled'),
      area: areaName(event.areaId),
      impact: `${impactMark(event.impact)} ${t(impactLabelKey(event.impact))}`,
      event,
    })),
    ...items.filter(({ item }) => overlaps(view, item.occurredOn!, item.endedOn ?? item.occurredOn)).map(({ item, log }) => ({
      key: `item-${item.id}`,
      start: item.occurredOn!,
      when: item.endedOn && item.endedOn !== item.occurredOn ? spanText(item.occurredOn!, item.endedOn) : day(item.occurredOn!),
      kind: t('lifeTimelineKindItem', { log: log.name }),
      what: item.title,
      area: areaName(log.areaId),
      impact: '',
    })),
  ].sort((left, right) => left.start.localeCompare(right.start) || left.key.localeCompare(right.key));
  const format = scoreFormat(language);

  return (
    <div className="life-timeline-list">
      {rows.length === 0 ? <p className="life-muted">{t('lifeTimelineNothingHere')}</p> : (
        <LifeTableScroll label={t('lifeTimelineListTitle')}>
          <table className="life-grid life-timeline-table">
            <caption className="sr-only">{t('lifeTimelineListTitle')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('lifeTimelineWhen')}</th>
                <th scope="col">{t('lifeTimelineWhat')}</th>
                <th scope="col">{t('lifeTimelineKind')}</th>
                <th scope="col">{t('lifeEventArea')}</th>
                <th scope="col">{t('lifeEventImpact')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.when}</th>
                  <td className="privacy-text">
                    {row.event ? <button type="button" className="life-link-button" onClick={() => onSelect(row.event!)}>{row.what}</button> : row.what}
                  </td>
                  <td>{row.kind}</td>
                  <td>{row.area}</td>
                  <td>{row.impact}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </LifeTableScroll>
      )}
      {scores.length > 0 && (
        <LifeTableScroll label={t('lifeTimelineScoresTitle')}>
          <table className="life-grid life-timeline-table">
            <caption className="life-group-title">{t('lifeTimelineScoresTitle')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('lifeChartPeriod')}</th>
                <th scope="col">{t('lifeTimelineLaneScore')}</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((score) => (
                <tr key={score.first}>
                  <th scope="row">{score.label}</th>
                  <td className="privacy-text">{t('lifeScoreOutOf', { score: format(score.score) })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </LifeTableScroll>
      )}
    </div>
  );
}

export default LifeTimelineList;
