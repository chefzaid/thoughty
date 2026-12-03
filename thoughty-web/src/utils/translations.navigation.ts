import type { Language } from './translations';

/** The main navigation's groups and the items only it names. */
export type NavigationTranslationKey =
  | 'navGroupJournaling'
  | 'navGroupSocial'
  | 'navGroupInsights'
  | 'navGroupData'
  | 'navGroupAdmin'
  | 'navYearInReview'
  | 'navLifeTracking'
  | 'navBrandHome';

export const navigationTranslations: Record<Language, Record<NavigationTranslationKey, string>> = {
  en: {
    navGroupJournaling: 'Journaling',
    navGroupSocial: 'Social',
    navGroupInsights: 'Insights',
    navGroupData: 'Data',
    navGroupAdmin: 'Admin',
    navYearInReview: 'Year in review',
    navLifeTracking: 'Life tracking',
    navBrandHome: 'Thoughty, go to journal',
  },
  fr: {
    navGroupJournaling: 'Écriture',
    navGroupSocial: 'Social',
    navGroupInsights: 'Analyses',
    navGroupData: 'Données',
    navGroupAdmin: 'Administration',
    navYearInReview: 'Bilan de l’année',
    navLifeTracking: 'Suivi de vie',
    navBrandHome: 'Thoughty, aller au journal',
  },
  es: {
    navGroupJournaling: 'Escritura',
    navGroupSocial: 'Social',
    navGroupInsights: 'Análisis',
    navGroupData: 'Datos',
    navGroupAdmin: 'Administración',
    navYearInReview: 'Resumen del año',
    navLifeTracking: 'Seguimiento vital',
    navBrandHome: 'Thoughty, ir al diario',
  },
};
