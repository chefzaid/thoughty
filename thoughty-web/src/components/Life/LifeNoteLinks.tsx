import { Link } from 'react-router-dom';

import { entryPermalinkPath } from '../../hooks/useAppQuickCapture';
import type { LifeEntryLink } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { lifePeriodText } from './lifeStatsFormat';
import './LifeLinks.css';

interface LifeNoteLinksProps {
  readonly links: readonly LifeEntryLink[];
  /** Names each note's value (Happiness · March 2026), for a list across metrics; left out under one value. */
  readonly named?: boolean;
  readonly language: Language;
  readonly onUnlink: (link: LifeEntryLink) => void;
  readonly t: TranslationFunction;
}

/**
 * Notes on values: each entry by its title (or its day), opening it in the journal, and a button that takes the link
 * away and keeps the entry. Titles are under the privacy blur.
 */
function LifeNoteLinks({ links, named = false, language, onUnlink, t }: LifeNoteLinksProps) {
  return (
    <ul className="life-note-list">
      {links.map((link) => {
        const value = `${link.metricName} · ${lifePeriodText(link.frequency, link.period, language, t)}`;
        const day = formatLifeDay(link.entryDate, language);
        const title = link.entryTitle ?? t('lifeNoteUntitled', { date: day });
        return (
          <li key={link.id} className="life-note">
            {named && <span className="life-note-value">{value}</span>}
            <Link to={entryPermalinkPath(link.entryId)} className="life-note-entry">
              <span className="privacy-text">{title}</span>
            </Link>
            <span className="life-muted">{day}</span>
            <button type="button" className="life-button life-button--small" aria-label={t('lifeNoteUnlinkLabel', { value })} onClick={() => onUnlink(link)}>
              {t('lifeNoteUnlink')}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default LifeNoteLinks;
