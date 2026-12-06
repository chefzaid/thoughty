import { useId, useState } from 'react';

import type { LifeEntryLink } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import LifeNoteForm from './LifeNoteForm';
import LifeNoteLinks from './LifeNoteLinks';
import type { GridCell } from './LifeValueGrid';

interface LifeCellNotesProps {
  /** The cell last used in the grid: a metric's period. */
  readonly cell: GridCell;
  /** The notes written about that value. */
  readonly notes: readonly LifeEntryLink[];
  readonly language: Language;
  /** Writes a note on the cell's value; resolves to the translation key of why it could not, or null. */
  readonly onWrite: (cell: GridCell, text: string) => Promise<string | null>;
  readonly onUnlink: (link: LifeEntryLink) => void;
  readonly t: TranslationFunction;
}

/**
 * Under a grid, the notes of the cell last used (ADR 0029 › Counters, item links and reflections): the entries written
 * about its value, each opening in the journal, and **Write a note** about it. It is the next stop of Tab after the grid,
 * so a note is written from the keyboard: a cell, Tab, Enter.
 */
function LifeCellNotes({ cell, notes, language, onWrite, onUnlink, t }: LifeCellNotesProps) {
  const [writing, setWriting] = useState(false);
  const id = useId();

  const write = async (text: string) => {
    const outcome = await onWrite(cell, text);
    if (!outcome) setWriting(false);
    return outcome;
  };

  return (
    <section className="life-cell-notes" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="life-cell-notes-title">{t('lifeCellNotesTitle', { cell: cell.label })}</h3>
      {notes.length > 0
        ? <LifeNoteLinks links={notes} language={language} onUnlink={onUnlink} t={t} />
        : !writing && <p className="life-muted">{t('lifeCellNotesEmpty')}</p>}
      {writing ? (
        <LifeNoteForm legend={t('lifeNoteOn', { value: cell.label })} onSave={write} onCancel={() => setWriting(false)} t={t} />
      ) : (
        <button type="button" className="life-button life-button--small" onClick={() => setWriting(true)} aria-label={t('lifeCellNoteWriteLabel', { cell: cell.label })}>
          <span className="codicon codicon-note" aria-hidden="true" /> {t('lifeNoteWrite')}
        </button>
      )}
    </section>
  );
}

export default LifeCellNotes;
