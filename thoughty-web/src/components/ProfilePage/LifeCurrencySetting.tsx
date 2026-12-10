import type { ChangeEvent } from 'react';

import { LIFE_CURRENCY_MAX_LENGTH, LIFE_CURRENCY_SUGGESTIONS } from '../../utils/lifeCurrency';
import type { TranslationFunction } from './types';

interface LifeCurrencySettingProps {
  readonly value: string | undefined;
  readonly isDark: boolean;
  readonly handleChange: (event: ChangeEvent<HTMLInputElement>) => void;
  readonly t: TranslationFunction;
}

/**
 * Profile › Life tracking's currency: the text new amount fields and the templates' amounts start with, picked from the
 * common ones or typed (up to eight characters, no spaces); left empty, amounts take the language's money.
 */
function LifeCurrencySetting({ value, isDark, handleChange, t }: LifeCurrencySettingProps) {
  return (
    <div className="setting-row">
      <label className="setting-label" htmlFor="profile-life-currency">{t('lifeCurrencySetting')}</label>
      <p className="setting-description" id="profile-life-currency-description">{t('lifeCurrencySettingDescription')}</p>
      <input
        id="profile-life-currency"
        name="lifeCurrency"
        list="profile-life-currencies"
        value={value ?? ''}
        maxLength={LIFE_CURRENCY_MAX_LENGTH}
        pattern="\S*"
        autoComplete="off"
        aria-describedby="profile-life-currency-description"
        onChange={handleChange}
        className={`setting-input ${isDark ? 'dark' : 'light'}`}
      />
      <datalist id="profile-life-currencies">
        {LIFE_CURRENCY_SUGGESTIONS.map((currency) => <option key={currency} value={currency} />)}
      </datalist>
    </div>
  );
}

export default LifeCurrencySetting;
