import { useId, useState } from 'react';

import type { LifeEntryLink, LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import LifeNoteForm from './LifeNoteForm';
import LifeNoteLinks from './LifeNoteLinks';
import { useLifeNoteActions } from './useLifeLinks';
import './LifeCounters.css';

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
 * with **Unlink** (the entry stays), and **Write about it**, a private entry for today linked to the item.
 */
function LifeLogItemNotes({ item, notes, diaryId, editable, language, onReport, onClose, t }: LifeLogItemNotesProps) {
  const actions = useLifeNoteActions();
  const [writing, setWriting] = useState(false);
  const id = useId();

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
    </section>
  );
}

export default LifeLogItemNotes;
