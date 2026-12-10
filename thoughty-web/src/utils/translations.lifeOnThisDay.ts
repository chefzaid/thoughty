import type { Language } from './translations';

/** Life tracking in Highlights' on this day (ADR 0029 › Links to the rest of Thoughty). */
export type LifeOnThisDayTranslationKey = 'lifeOnThisDayTitle' | 'lifeOnThisDayDays';

export const lifeOnThisDayTranslations: Record<Language, Record<LifeOnThisDayTranslationKey, string>> = {
  en: {
    lifeOnThisDayTitle: 'On this day in your logs',
    lifeOnThisDayDays: '{first} to {last}',
  },
  fr: {
    lifeOnThisDayTitle: 'Ce jour-là dans vos carnets',
    lifeOnThisDayDays: 'du {first} au {last}',
  },
  es: {
    lifeOnThisDayTitle: 'Un día como hoy en tus registros',
    lifeOnThisDayDays: 'del {first} al {last}',
  },
};
