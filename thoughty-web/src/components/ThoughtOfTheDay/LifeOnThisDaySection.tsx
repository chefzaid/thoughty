import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeOnThisDayService, type LifeOnThisDayItem } from '../../services/api';
import { getLifeAreaPath } from '../../types/navigation';
import { writersToday } from '../../utils/entryDate';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from '../Life/lifeDates';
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

/**
 * Highlights' Life tracking on this day (ADR 0029 › Links to the rest of Thoughty), while Life tracking is on: the log
 * items happening on this month and day in earlier years ("a year ago today you were in Lisbon"), grouped by how many
 * years ago, each opening its area. Nothing shows without one. The titles follow the privacy blur.
 */
function LifeOnThisDaySection({ language, onOpenArea, t }: LifeOnThisDaySectionProps) {
  const service = useAuthenticatedService(createLifeOnThisDayService);
  const today = writersToday();
  const found = useQuery({
    queryKey: ['life', 'onThisDay', today],
    queryFn: async () => {
      const result = await service.items(today);
      if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
      return result.data.items;
    },
  });
  const items = found.data ?? [];
  if (items.length === 0) return null;
  const years = [...new Set(items.map((item) => item.yearsAgo))].sort((left, right) => left - right);

  return (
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
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export default LifeOnThisDaySection;
