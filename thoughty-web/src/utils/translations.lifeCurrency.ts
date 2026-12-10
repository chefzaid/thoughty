import type { Language } from './translations';

/** Profile › Life tracking's currency (ADR 0029 › Settings): what amounts start with. */
export type LifeCurrencyTranslationKey = 'lifeCurrencySetting' | 'lifeCurrencySettingDescription';

export const lifeCurrencyTranslations: Record<Language, Record<LifeCurrencyTranslationKey, string>> = {
  en: {
    lifeCurrencySetting: 'Currency for amounts',
    lifeCurrencySettingDescription: 'New amount fields and the templates’ amounts start with it, such as € or CHF. Left empty, they use $ in English and € in French and Spanish.',
  },
  fr: {
    lifeCurrencySetting: 'Devise des montants',
    lifeCurrencySettingDescription: 'Les nouveaux champs de montant et les montants des modèles la reprennent, comme € ou CHF. Vide, ils utilisent $ en anglais et € en français et en espagnol.',
  },
  es: {
    lifeCurrencySetting: 'Moneda de los importes',
    lifeCurrencySettingDescription: 'Los nuevos campos de importe y los importes de las plantillas la usan, como € o CHF. Vacía, usan $ en inglés y € en francés y español.',
  },
};
