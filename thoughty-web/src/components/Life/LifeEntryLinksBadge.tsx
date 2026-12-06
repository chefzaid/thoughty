import { Link } from 'react-router-dom';

import { getLifeAreaPath, getLifeTimelinePath, type TranslationFunction } from '../../types';
import { resolveLanguage } from '../../utils/language';
import { useEntryLifeLinks } from './lifeEntryLinksContext';
import { useEntryLifeEvent } from './lifeEventsContext';
import { impactLabelKey, impactMark } from './lifeTimeline';
import { linkSubject } from './lifeLinkSubject';

/**
 * The link back from an entry to the values and log items it is about: each value's metric and period, or the item and
 * its log, opening its area's page in Life tracking; and, for an entry marked as a life event, its impact, opening the
 * life timeline. Nothing for an entry that is neither.
 */
export default function LifeEntryLinksBadge({ entryId, isDark, language, t }: Readonly<{ entryId: number; isDark: boolean; language?: string; t: TranslationFunction }>) {
  const links = useEntryLifeLinks(entryId);
  const { event } = useEntryLifeEvent(entryId);
  if (links.length === 0 && !event) return null;
  const reader = resolveLanguage(language);
  return (
    <>
      {event && (
        <Link
          to={getLifeTimelinePath()}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${isDark ? 'border-amber-400/40 text-amber-200 hover:bg-amber-500/10' : 'border-amber-300 text-amber-900 hover:bg-amber-50'}`}
          aria-label={t('lifeEventBadgeRead', { impact: t(impactLabelKey(event.impact)) })}
        >
          <span aria-hidden="true">{impactMark(event.impact)}</span>
          <span>{t('lifeEventBadge')}</span>
        </Link>
      )}
      {links.map((link) => {
        const value = linkSubject(link, reader, t);
        return (
          <Link
            key={link.id}
            to={getLifeAreaPath(link.areaId)}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${isDark ? 'border-teal-400/40 text-teal-200 hover:bg-teal-500/10' : 'border-teal-300 text-teal-800 hover:bg-teal-50'}`}
            aria-label={t(link.logItemId === null ? 'lifeEntryNoteOn' : 'lifeEntryItemNoteOn', { value, area: link.areaName })}
          >
            <span aria-hidden="true">{link.areaIcon || '🧭'}</span>
            <span className={link.logItemId === null ? undefined : 'privacy-text'}>{value}</span>
          </Link>
        );
      })}
    </>
  );
}
