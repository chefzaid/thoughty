import type { Language } from './translations';

export type EntryTitleTimeTranslationKey =
  | 'entryTitleLabel'
  | 'entryTitlePlaceholder'
  | 'entryDateLabel'
  | 'entryTextLabel'
  | 'entryTimeLabel'
  | 'entryTimeNow'
  | 'entryTimeNowLabel'
  | 'entryTimeClear'
  | 'entryTimeOrderHint'
  | 'entryLinkNumberHint'
  | 'revisionTitle'
  | 'titlePlacement'
  | 'titlePlacementHeader'
  | 'titlePlacementFirstLine';

export const entryTitleTimeTranslations: Record<Language, Record<EntryTitleTimeTranslationKey, string>> = {
  en: {
    entryTitleLabel: 'Title (optional)',
    entryTitlePlaceholder: 'Title (optional)',
    entryDateLabel: 'Date of the entry',
    entryTextLabel: 'Text of the entry',
    entryTimeLabel: 'Time of day (optional)',
    entryTimeNow: 'Now',
    entryTimeNowLabel: 'Set the time of day to now',
    entryTimeClear: 'Remove the time of day',
    entryTimeOrderHint: 'Entries with a time are listed by it, after the entries without one; drag only reorders those.',
    entryLinkNumberHint: 'Link to this entry with {reference}. Times never change this number.',
    revisionTitle: 'Title: {title}',
    titlePlacement: 'Entry titles',
    titlePlacementHeader: 'On the header line',
    titlePlacementFirstLine: 'First line of the entry',
  },
  fr: {
    entryTitleLabel: 'Titre (facultatif)',
    entryTitlePlaceholder: 'Titre (facultatif)',
    entryDateLabel: 'Date de l’entrée',
    entryTextLabel: 'Texte de l’entrée',
    entryTimeLabel: 'Heure (facultative)',
    entryTimeNow: 'Maintenant',
    entryTimeNowLabel: 'Mettre l’heure actuelle',
    entryTimeClear: 'Retirer l’heure',
    entryTimeOrderHint: 'Les entrées qui ont une heure sont classées par heure, après celles qui n’en ont pas ; le glisser-déposer ne réorganise que ces dernières.',
    entryLinkNumberHint: 'Liez cette entrée avec {reference}. Les heures ne changent jamais ce numéro.',
    revisionTitle: 'Titre : {title}',
    titlePlacement: 'Titres des entrées',
    titlePlacementHeader: 'Sur la ligne d’en-tête',
    titlePlacementFirstLine: 'Première ligne de l’entrée',
  },
  es: {
    entryTitleLabel: 'Título (opcional)',
    entryTitlePlaceholder: 'Título (opcional)',
    entryDateLabel: 'Fecha de la entrada',
    entryTextLabel: 'Texto de la entrada',
    entryTimeLabel: 'Hora del día (opcional)',
    entryTimeNow: 'Ahora',
    entryTimeNowLabel: 'Poner la hora actual',
    entryTimeClear: 'Quitar la hora del día',
    entryTimeOrderHint:
      'Las entradas con hora se ordenan por ella, después de las que no tienen; arrastrar solo reordena estas últimas.',
    entryLinkNumberHint: 'Enlaza a esta entrada con {reference}. Las horas nunca cambian este número.',
    revisionTitle: 'Título: {title}',
    titlePlacement: 'Títulos de las entradas',
    titlePlacementHeader: 'En la línea del encabezado',
    titlePlacementFirstLine: 'Primera línea de la entrada',
  },
};
