import { Link } from 'react-router-dom';

import { getLifeAreaPath, type TranslationFunction } from '../../types';
import { resolveLanguage } from '../../utils/language';
import { useEntryLifeLinks } from './lifeEntryLinksContext';
import { linkSubject } from './lifeLinkSubject';

/**
 * The link back from an entry to the values and log items it is about: each value's metric and period, or the item and
 * its log, opening its area's page in Life tracking. Nothing for an entry that is no note.
 */
export default function LifeEntryLinksBadge({ entryId, isDark, language, t }: Readonly<{ entryId: number; isDark: boolean; language?: string; t: TranslationFunction }>) {
  const links = useEntryLifeLinks(entryId);
  if (links.length === 0) return null;
  const reader = resolveLanguage(language);
  return (
    <>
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
