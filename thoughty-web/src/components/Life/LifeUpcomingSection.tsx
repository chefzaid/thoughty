import { useId, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeLogService, createLifeOnThisDayService, type LifeUpcomingItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { getLifeAreaPath } from '../../types/navigation';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { lifeLoaded } from './lifeQueryUtils';
import { upcomingCountdownText } from './lifeUpcoming';
import { LIFE_QUERY_KEY } from './useLife';
import './LifeUpcomingSection.css';

interface LifeUpcomingSectionProps {
  readonly language: Language;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly t: TranslationFunction;
}

/**
 * Upcoming planned log items (appointments, check-ups and scheduled plans) within the next 30 days, shown at the top
 * of `/life` with countdown badges, area links and a one-click **Mark done** button. Renders nothing when none is due.
 */
function LifeUpcomingSection({ language, onReport, t }: LifeUpcomingSectionProps) {
  const id = useId();
  const today = writersToday();
  const onThisDay = useAuthenticatedService(createLifeOnThisDayService);
  const logs = useAuthenticatedService(createLifeLogService);
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ['life', 'onThisDay', today],
    queryFn: async () => lifeLoaded(await onThisDay.items(today)),
  });

  const upcoming = query.data?.upcoming ?? [];
  if (upcoming.length === 0) return null;

  const markDone = async (item: LifeUpcomingItem) => {
    setBusyId(item.itemId);
    try {
      const result = await logs.updateItem(item.itemId, { status: 'done' });
      await queryClient.invalidateQueries({ queryKey: LIFE_QUERY_KEY });
      onReport(result.data ? null : result.error ?? 'lifeSaveFailed', t('lifeUpcomingMarkedDone', { title: item.title }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="life-upcoming-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-upcoming-title">
        <span className="codicon codicon-calendar" aria-hidden="true" /> {t('lifeUpcomingTitle')}
      </h2>
      <ul className="life-upcoming-list">
        {upcoming.map((item) => (
          <li key={item.itemId} className="life-upcoming-row">
            <div className="life-upcoming-main">
              <Link to={getLifeAreaPath(item.areaId)} className="life-upcoming-link privacy-text">
                {item.title}
              </Link>
              <span className="life-upcoming-meta">
                {[item.logIcon, item.logName].filter(Boolean).join(' ')} · {item.areaName} · {formatLifeDay(item.occurredOn, language)}
              </span>
            </div>
            <div className="life-upcoming-actions">
              <span className={item.daysUntil <= 1 ? 'life-upcoming-badge life-upcoming-badge--today' : 'life-upcoming-badge'}>
                {upcomingCountdownText(item.daysUntil, t)}
              </span>
              <button
                type="button"
                className="life-button life-button--compact"
                disabled={busyId === item.itemId}
                onClick={() => void markDone(item)}
              >
                {t('lifeUpcomingMarkDone')}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default LifeUpcomingSection;
