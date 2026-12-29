import type { Language } from './translations';

/** Profile › Life tracking's currency and first month of the year (ADR 0029 › Settings). */
export type LifeCurrencyTranslationKey =
  | 'lifeCurrencySetting'
  | 'lifeCurrencySettingDescription'
  | 'lifeYearStartSetting'
  | 'lifeYearStartSettingDescription';

export const lifeCurrencyTranslations: Record<Language, Record<LifeCurrencyTranslationKey, string>> = {
  en: {
    lifeCurrencySetting: 'Currency for amounts',
    lifeCurrencySettingDescription: 'New amount fields and the templates’ amounts start with it, such as € or CHF. Left empty, they use $ in English and € in French and Spanish.',
    lifeYearStartSetting: 'First month of the year',
    lifeYearStartSettingDescription: 'Starts Life tracking’s monthly grids, heatmaps and log matrices on this month (for a personal, academic or fiscal year).',
  },
  fr: {
    lifeCurrencySetting: 'Devise des montants',
    lifeCurrencySettingDescription: 'Les nouveaux champs de montant et les montants des modèles la reprennent, comme € ou CHF. Vide, ils utilisent $ en anglais et € en français et en espagnol.',
    lifeYearStartSetting: 'Premier mois de l’année',
    lifeYearStartSettingDescription: 'Fait commencer les grilles mensuelles, cartes de chaleur et matrices des carnets du suivi de vie sur ce mois (année personnelle, scolaire ou fiscale).',
  },
  es: {
    lifeCurrencySetting: 'Moneda de los importes',
    lifeCurrencySettingDescription: 'Los nuevos campos de importe y los importes de las plantillas la usan, como € o CHF. Vacía, usan $ en inglés y € en francés y español.',
    lifeYearStartSetting: 'Primer mes del año',
    lifeYearStartSettingDescription: 'Empieza las cuadrículas mensuales, mapas de calor y matrices de registros del seguimiento vital en este mes (año personal, académico o fiscal).',
  },
};
