import { useId, useState } from 'react';
import { Link } from 'react-router-dom';

import { entryPermalinkPath } from '../../hooks/useAppQuickCapture';
import type { LifeEntryLink, LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import LifeNoteForm from './LifeNoteForm';
import LifeNoteLinks from './LifeNoteLinks';
import { useLifeItemEntries, useLifeNoteActions } from './useLifeLinks';
import './LifeCounters.css';
import './LifeLinks.css';

const FIRST_ENTRIES = 10;
const MAX_ENTRIES = 50;

interface LifeLogItemNotesProps {
  readonly item: LifeLogItem;
  /** The entries written about the item. */
  readonly notes: readonly LifeEntryLink[];
  /** The area's diary, where a new entry goes; null for the default diary. */
  readonly diaryId: number | null;
  /** False in an archived log, whose items keep their entries as they are. */
  readonly editable: boolean;
  readonly language: Language;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly onClose: () => void;
  readonly t: TranslationFunction;
}

/**
 * The entries written about a log item (ADR 0029 › Counters, item links and reflections): each opening in the journal,
 * with **Unlink** (the entry stays), **Write about it** (a private entry for today linked to the item), and—when the
 * item has dates—the entries written during its days (excluding any already listed above).
 */
function LifeLogItemNotes({ item, notes, diaryId, editable, language, onReport, onClose, t }: LifeLogItemNotesProps) {
  const actions = useLifeNoteActions();
  const [writing, setWriting] = useState(false);
  const [limit, setLimit] = useState(FIRST_ENTRIES);
  const dated = item.occurredOn !== null;
  const during = useLifeItemEntries(item.id, limit, dated);
  const id = useId();
  const linkedIds = new Set(notes.map((link) => link.entryId));
  const duringEntries = (during.data?.entries ?? []).filter((entry) => !linkedIds.has(entry.id));

  const write = async (text: string) => {
    const outcome = await actions.writeAboutItem(item, text, diaryId);
    if (!outcome) {
      setWriting(false);
      onReport(null, t('lifeItemNoteSaved'));
    }
    return outcome;
  };

  return (
    <section className="life-form life-item-notes" aria-labelledby={`${id}-title`}>
      <div className="life-section-header">
        <h4 id={`${id}-title`} className="life-form-title">{t('lifeItemNotesTitle')} <span className="privacy-text">{item.title}</span></h4>
        <button type="button" className="life-button life-button--small" onClick={onClose}>{t('lifeClose')}</button>
      </div>
      {notes.length > 0
        ? <LifeNoteLinks links={notes} language={language} onUnlink={(link) => void actions.unlink(link.id).then((outcome) => onReport(outcome, t('lifeNoteUnlinked')))} t={t} />
        : !writing && <p className="life-muted">{t('lifeItemNotesEmpty')}</p>}
      {editable && (writing
        ? <LifeNoteForm legend={t('lifeItemNoteWriteTitle')} onSave={write} onCancel={() => setWriting(false)} t={t} />
        : <button type="button" className="life-button" onClick={() => setWriting(true)}>{t('lifeItemNoteWrite')}</button>)}
      {dated && (
        <div className="life-item-during">
          <h5 className="life-form-title">{t('lifeItemDuringTitle')}</h5>
          {during.isError && <p className="life-error" role="alert">{t('lifeAreaEntriesFailed')}</p>}
          {during.data && (duringEntries.length === 0 ? <p className="life-muted">{t('lifeItemDuringEmpty')}</p> : (
            <ul className="life-entry-list">
              {duringEntries.map((entry) => (
                <li key={entry.id} className="life-entry">
                  <Link to={entryPermalinkPath(entry.id)} className="life-entry-title">
                    <span className="privacy-text">{entry.title || formatLifeDay(entry.date, language)}</span>
                  </Link>
                  <span className="life-muted">{formatLifeDay(entry.date, language)}{entry.tags.length > 0 ? ` · ${entry.tags.map((tag) => `#${tag}`).join(' ')}` : ''}</span>
                  {entry.excerpt && <p className="life-entry-excerpt privacy-text">{entry.excerpt}</p>}
                </li>
              ))}
            </ul>
          ))}
          {during.data?.hasMore && limit < MAX_ENTRIES && (
            <button type="button" className="life-button" onClick={() => setLimit((count) => Math.min(MAX_ENTRIES, count + FIRST_ENTRIES))}>
              {t('lifeAreaEntriesMore')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default LifeLogItemNotes;
