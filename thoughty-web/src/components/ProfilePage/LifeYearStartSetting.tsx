import type { ChangeEvent } from 'react';

import { monthName } from '../../utils/calendarNames';
import { resolveLanguage } from '../../utils/language';
import { LIFE_YEAR_START_MONTHS, parseLifeYearStartMonth } from '../../utils/lifeYearStart';
import type { TranslationFunction } from './types';

interface LifeYearStartSettingProps {
  readonly value: string | undefined;
  readonly language: string | undefined;
  readonly isDark: boolean;
  readonly handleChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  readonly t: TranslationFunction;
}

/**
 * Profile › Life tracking's first month of the year: January (1, default) through December (12), saved as
 * `lifeYearStartMonth`. Monthly grids, metric heatmaps and log year × month matrices start their year on this month.
 */
function LifeYearStartSetting({ value, language, isDark, handleChange, t }: LifeYearStartSettingProps) {
  const resolvedLanguage = resolveLanguage(language);
  const selected = String(parseLifeYearStartMonth(value));

  return (
    <div className="setting-row">
      <label className="setting-label" htmlFor="profile-life-year-start">{t('lifeYearStartSetting')}</label>
      <p className="setting-description" id="profile-life-year-start-description">{t('lifeYearStartSettingDescription')}</p>
      <select
        id="profile-life-year-start"
        name="lifeYearStartMonth"
        value={selected}
        aria-describedby="profile-life-year-start-description"
        onChange={handleChange}
        className={`setting-input ${isDark ? 'dark' : 'light'}`}
      >
        {LIFE_YEAR_START_MONTHS.map((month) => (
          <option key={month} value={String(month)}>
            {monthName(month, resolvedLanguage)}
          </option>
        ))}
      </select>
    </div>
  );
}

export default LifeYearStartSetting;
