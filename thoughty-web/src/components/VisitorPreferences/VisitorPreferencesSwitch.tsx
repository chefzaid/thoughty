import type { VisitorPreferences } from '../../hooks/useVisitorPreferences';
import type { TranslationFunction } from '../../types';
import { LANGUAGE_CHOICES } from '../../utils/language';
import type { Language } from '../../utils/translations';
import { MoonIcon, SunIcon } from '../ThemeIcons/ThemeIcons';
import './VisitorPreferencesSwitch.css';

interface VisitorPreferencesSwitchProps {
  readonly preferences: VisitorPreferences;
  /** The languages to offer, when the page is written in only some of them; every interface language by default. */
  readonly languages?: readonly Language[];
  readonly t: TranslationFunction;
}

/**
 * The language and theme switch of the public pages, for a visitor without a session: it overrides
 * the browser's language and the system theme, and this browser remembers the choice.
 */
export default function VisitorPreferencesSwitch({ preferences, languages, t }: VisitorPreferencesSwitchProps) {
  const { language, theme, chooseLanguage, chooseTheme } = preferences;
  const nextTheme = theme === 'light' ? 'dark' : 'light';

  return (
    <div className={`visitor-preferences ${theme}`} role="group" aria-label={t('visitorPreferencesLabel')}>
      <div className="visitor-preferences-languages" role="group" aria-label={t('language')}>
        {/* Each interface language, shown by its code and named in its own language */}
        {LANGUAGE_CHOICES.filter(({ code }) => !languages || languages.includes(code)).map(({ code, short, name }) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-label={name}
            aria-pressed={language === code}
            onClick={() => chooseLanguage(code)}
          >
            {short}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="visitor-preferences-theme"
        aria-label={t(nextTheme === 'light' ? 'visitorThemeUseLight' : 'visitorThemeUseDark')}
        title={t(nextTheme === 'light' ? 'visitorThemeUseLight' : 'visitorThemeUseDark')}
        onClick={() => chooseTheme(nextTheme)}
      >
        {nextTheme === 'light' ? <SunIcon /> : <MoonIcon />}
      </button>
    </div>
  );
}
