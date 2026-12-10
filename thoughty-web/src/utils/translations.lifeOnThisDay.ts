import type { Language } from './translations';

/** Life tracking in Highlights' on this day (ADR 0029 › Links to the rest of Thoughty). */
export type LifeOnThisDayTranslationKey = 'lifeOnThisDayTitle' | 'lifeOnThisDayDays' | 'lifeOnThisDayValues';

export const lifeOnThisDayTranslations: Record<Language, Record<LifeOnThisDayTranslationKey, string>> = {
  en: {
    lifeOnThisDayTitle: 'On this day in Life tracking',
    lifeOnThisDayDays: '{first} to {last}',
    lifeOnThisDayValues: 'What you recorded',
  },
  fr: {
    lifeOnThisDayTitle: 'Ce jour-là dans votre suivi de vie',
    lifeOnThisDayDays: 'du {first} au {last}',
    lifeOnThisDayValues: 'Ce que vous avez noté',
  },
  es: {
    lifeOnThisDayTitle: 'Un día como hoy en tu seguimiento vital',
    lifeOnThisDayDays: 'del {first} al {last}',
    lifeOnThisDayValues: 'Lo que registraste',
  },
};
