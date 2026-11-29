import { useState } from 'react';

import type { EntryAudienceInput } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { getVisibilityButtonClass } from '../../utils/entryVisibility';
import type { Language } from '../../utils/translations';
import VisibilityIcon from '../VisibilityIcon/VisibilityIcon';
import AudienceDialog from './AudienceDialog';

interface SelectedPeopleButtonProps {
  /** Whether the entry being written is shared with selected people. */
  readonly active: boolean;
  /** The people and lists chosen in this form; null keeps the saved entry's (`entryId`). */
  readonly audience: EntryAudienceInput | null;
  readonly entryId?: number | null;
  readonly disabled?: boolean;
  /** Why the button cannot be used, when it is disabled. */
  readonly disabledTitle?: string;
  readonly onChoose: (audience: EntryAudienceInput) => void;
  readonly theme: 'light' | 'dark';
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * The composer's and the entry editor's "Selected people" visibility, beside the private and public switch: it
 * opens the dialog that chooses who reads the entry, and the choice is saved with the entry.
 */
export default function SelectedPeopleButton({
  active,
  audience,
  entryId = null,
  disabled = false,
  disabledTitle,
  onChoose,
  theme,
  language,
  t,
}: SelectedPeopleButtonProps) {
  const [open, setOpen] = useState(false);
  const label = t('shareWithSelected');
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        aria-pressed={active}
        aria-label={label}
        title={disabled && disabledTitle ? disabledTitle : label}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all disabled:cursor-not-allowed disabled:opacity-60 ${getVisibilityButtonClass(active ? 'selected' : 'private', theme)}`}
      >
        <VisibilityIcon visibility="selected" className="w-5 h-5" />
      </button>
      {open && (
        <AudienceDialog
          initial={audience ?? (entryId === null ? { readerIds: [], listIds: [] } : null)}
          entryId={entryId}
          isDark={theme !== 'light'}
          language={language}
          t={t}
          onSave={(chosen) => {
            onChoose(chosen);
            return null;
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
