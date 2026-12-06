import { useState } from 'react';
import { Link } from 'react-router-dom';

import { entryPermalinkPath } from '../../hooks/useAppQuickCapture';
import type { LifeArea, LifeEvent } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { getAttachmentUrl } from '../../utils/attachments';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import LifeEventDialog from './LifeEventDialog';
import { impactLabelKey, impactMark, impactTone } from './lifeTimeline';

interface LifeEventCardProps {
  readonly event: LifeEvent;
  readonly areas: readonly LifeArea[];
  readonly theme: 'light' | 'dark';
  readonly onClose: () => void;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * A life event opened from the timeline: its day, title, area and impact, the entry's first words and photos, a link to
 * the entry in the journal, and its mark to change or take off. The words and photos follow the privacy blur.
 */
function LifeEventCard({ event, areas, theme, onClose, language, t }: LifeEventCardProps) {
  const [editing, setEditing] = useState(false);
  const area = areas.find((each) => each.id === event.areaId);
  const title = event.title?.trim() || t('lifeEventUntitled');
  return (
    <article className={`life-event-card life-event-card--${impactTone(event.impact)}`} aria-labelledby={`life-event-${event.id}`}>
      <header className="life-section-header">
        <h3 id={`life-event-${event.id}`} className="life-group-title privacy-text">{title}</h3>
        <button type="button" className="life-icon-button" onClick={onClose} aria-label={t('lifeEventCardClose')}>
          <span className="codicon codicon-close" aria-hidden="true" />
        </button>
      </header>
      <p className="life-muted">
        {[
          formatLifeDay(event.date, language),
          area ? [area.icon, area.name].filter(Boolean).join(' ') : t('lifeEventNoArea'),
          `${impactMark(event.impact)} ${t(impactLabelKey(event.impact))}`,
        ].join(' · ')}
      </p>
      {event.excerpt && <p className="life-event-excerpt privacy-text">{event.excerpt}</p>}
      {event.photos.length > 0 && (
        <ul className="life-event-photos privacy-text">
          {event.photos.map((photo) => (
            <li key={photo.id}><img src={getAttachmentUrl(photo.storedFilename)} alt={photo.originalFilename} loading="lazy" /></li>
          ))}
        </ul>
      )}
      <div className="life-event-actions">
        <Link className="life-button" to={entryPermalinkPath(event.entryId)}>
          <span className="codicon codicon-book" aria-hidden="true" /> {t('lifeEventOpenEntry')}
        </Link>
        <button type="button" className="life-button" onClick={() => setEditing(true)}>
          <span className="codicon codicon-edit" aria-hidden="true" /> {t('lifeEventEditAction')}
        </button>
      </div>
      {editing && (
        <LifeEventDialog
          entry={{ id: event.entryId, date: event.date, title: event.title }}
          event={event}
          isDark={theme !== 'light'}
          language={language}
          onClose={() => setEditing(false)}
          t={t}
        />
      )}
    </article>
  );
}

export default LifeEventCard;
