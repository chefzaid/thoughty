import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeOnThisDayService, type LifeMetric, type LifeOnThisDayItem, type LifeOnThisDayValue } from '../../services/api';
import { getLifeAreaPath } from '../../types/navigation';
import { writersToday } from '../../utils/entryDate';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { lifeCellHint, lifeCellText, lifeWords } from '../Life/lifeCells';
import { formatLifeDay } from '../Life/lifeDates';
import { upcomingCountdownText } from '../Life/lifeUpcoming';
import { unitText } from '../Life/lifeMetricSummary';
import { lifeLoaded } from '../Life/lifeQueryUtils';
import { lifeNumberFormat } from '../Life/lifeValues';
import './OnThisDaySection.css';

interface LifeOnThisDaySectionProps {
  readonly language: Language;
  /** Leaves Highlights for the item's area. */
  readonly onOpenArea: () => void;
  readonly t: (key: string, params?: Record<string, string | number>) => string;
}

/** An item's days: the day it happened, or from it to its last day. */
function daysText(item: LifeOnThisDayItem, language: Language, t: LifeOnThisDaySectionProps['t']): string {
  const first = formatLifeDay(item.occurredOn, language);
  return item.endedOn && item.endedOn !== item.occurredOn ? t('lifeOnThisDayDays', { first, last: formatLifeDay(item.endedOn, language) }) : first;
}

/** A value in its metric's words: a rating out of its scale with its label (`4/5, Good`), the others as the grids write them with their unit. */
function valueText(found: LifeOnThisDayValue, language: Language, t: LifeOnThisDaySectionProps['t']): string {
  const metric = { ...found, id: found.metricId, name: found.metricName } as unknown as LifeMetric;
  const cell = { value: found.value, text: null, notApplicable: false };
  const text = lifeCellText(metric, cell, lifeWords(t), lifeNumberFormat(language));
  if (found.type !== 'rating') {
    // Hours read as 7:30 already; minutes and a number's unit follow the value
    const unit = found.type === 'duration' && found.unit === 'hours' ? null : unitText(metric, t);
    return unit ? `${text} ${unit}` : text;
  }
  const label = lifeCellHint(metric, cell, lifeWords(t));
  const scaled = found.maxValue === null ? text : `${text}/${lifeNumberFormat(language)(found.maxValue)}`;
  return label ? `${scaled}, ${label}` : scaled;
}

/**
 * Highlights' Life tracking on this day (ADR 0029 › Links to the rest of Thoughty), while Life tracking is on: the log
 * items happening on this month and day in earlier years ("a year ago today you were in Lisbon"), and the daily ratings,
 * numbers, durations, yes or no and choices recorded that day ("your mood was 4/5"), grouped by how many years ago, each
 * opening its area. Nothing shows without one. The titles and values follow the privacy blur.
 */
function LifeOnThisDaySection({ language, onOpenArea, t }: LifeOnThisDaySectionProps) {
  const service = useAuthenticatedService(createLifeOnThisDayService);
  const today = writersToday();
  const found = useQuery({
    queryKey: ['life', 'onThisDay', today],
    queryFn: async () => lifeLoaded(await service.items(today)),
  });
  const items = found.data?.items ?? [];
  const values = found.data?.values ?? [];
  const upcoming = found.data?.upcoming ?? [];
  if (items.length === 0 && values.length === 0 && upcoming.length === 0) return null;
  const years = [...new Set([...items, ...values].map((each) => each.yearsAgo))].sort((left, right) => left - right);

  return (
    <>
      {upcoming.length > 0 && (
        <div className="highlight-section on-this-day life-on-this-day">
          <h3 className="section-title">
            <span className="codicon codicon-calendar" aria-hidden="true" />
            {t('lifeUpcomingTitle')}
          </h3>
          <ul className="life-on-this-day-items">
            {upcoming.map((item) => (
              <li key={item.itemId}>
                <Link to={getLifeAreaPath(item.areaId)} onClick={onOpenArea} className="life-on-this-day-item">
                  <span className="life-on-this-day-title privacy-text">{item.title}</span>
                  <span className="life-on-this-day-meta">
                    {upcomingCountdownText(item.daysUntil, t)} · {[item.logIcon, item.logName].filter(Boolean).join(' ')} · {formatLifeDay(item.occurredOn, language)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {years.length > 0 && (
        <div className="highlight-section on-this-day life-on-this-day">
          <h3 className="section-title">
            <span className="codicon codicon-history" aria-hidden="true" />
            {t('lifeOnThisDayTitle')}
          </h3>
          <div className="on-this-day-entries">
            {years.map((yearsAgo) => (
              <div key={yearsAgo} className="year-group">
                <div className="year-badge">{pluralPhrase(t, 'yearsAgo', yearsAgo, language)}</div>
                <ul className="life-on-this-day-items">
                  {items.filter((item) => item.yearsAgo === yearsAgo).map((item) => (
                    <li key={item.itemId}>
                      <Link to={getLifeAreaPath(item.areaId)} onClick={onOpenArea} className="life-on-this-day-item">
                        <span className="life-on-this-day-title privacy-text">{item.title}</span>
                        <span className="life-on-this-day-meta">
                          {[item.logIcon, item.logName].filter(Boolean).join(' ')} · {daysText(item, language, t)}
                        </span>
                      </Link>
                    </li>
                  ))}
                  {values.filter((value) => value.yearsAgo === yearsAgo).map((value) => (
                    <li key={`value-${value.metricId}`}>
                      <Link to={getLifeAreaPath(value.areaId)} onClick={onOpenArea} className="life-on-this-day-item">
                        <span className="life-on-this-day-title">
                          {value.metricName} <span className="privacy-text">{valueText(value, language, t)}</span>
                        </span>
                        <span className="life-on-this-day-meta">{[value.areaIcon, value.areaName].filter(Boolean).join(' ')} · {t('lifeOnThisDayValues')}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default LifeOnThisDaySection;
