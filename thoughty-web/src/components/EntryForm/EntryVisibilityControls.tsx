import type { EntryAudienceInput } from '../../services/api/audiencesService';
import type { Entry, TranslationFunction } from '../../types';
import { getVisibilityButtonClass } from '../../utils/entryVisibility';
import type { Language } from '../../utils/translations';
import SelectedPeopleButton from '../Audience/SelectedPeopleButton';
import VisibilityIcon from '../VisibilityIcon/VisibilityIcon';

interface EntryVisibilityControlsProps {
  readonly visibility: Entry['visibility'];
  /** Private to public, and public or selected people back to private. */
  readonly onToggle: () => void;
  readonly toggleDisabled: boolean;
  readonly toggleTitle: string;
  /** The people and lists chosen in this form; null keeps those of the saved entry (`entryId`). */
  readonly audience: EntryAudienceInput | null;
  readonly entryId?: number | null;
  /** Shares the entry with the people chosen; left out, the form offers private and public alone. */
  readonly onChooseAudience?: (audience: EntryAudienceInput) => void;
  readonly selectedDisabled: boolean;
  readonly selectedDisabledTitle?: string;
  readonly iconClassName?: string;
  readonly theme?: 'light' | 'dark';
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** Where a form chooses who reads the entry: the private and public switch, and "Selected people" beside it. */
export default function EntryVisibilityControls({
  visibility,
  onToggle,
  toggleDisabled,
  toggleTitle,
  audience,
  entryId = null,
  onChooseAudience,
  selectedDisabled,
  selectedDisabledTitle,
  iconClassName = 'w-5 h-5',
  theme,
  language,
  t,
}: EntryVisibilityControlsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        disabled={toggleDisabled}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-60 ${getVisibilityButtonClass(visibility, theme)}`}
        title={toggleTitle}
        aria-label={toggleTitle}
      >
        <VisibilityIcon visibility={visibility} className={iconClassName} />
      </button>
      {onChooseAudience && (
        <SelectedPeopleButton
          active={visibility === 'selected'}
          audience={audience}
          entryId={entryId}
          disabled={selectedDisabled}
          disabledTitle={selectedDisabledTitle}
          onChoose={onChooseAudience}
          theme={theme ?? 'dark'}
          language={language}
          t={t}
        />
      )}
    </>
  );
}
