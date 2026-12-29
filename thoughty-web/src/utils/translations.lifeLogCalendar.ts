import type { Language } from './translations';

/** A log's calendar view (ADR 0029 › Logs), its items on the days they covered a month at a time, sorting its items, and repeating items. */
export type LifeLogCalendarTranslationKey =
  | 'lifeLogViewCalendar'
  | 'lifeLogCalendarMove'
  | 'lifeLogCalendarEarlier'
  | 'lifeLogCalendarLater'
  | 'lifeLogCalendarThisMonth'
  | 'lifeLogCalendarUndated_one'
  | 'lifeLogCalendarUndated_other'
  | 'lifeLogSort'
  | 'lifeLogSortNewest'
  | 'lifeLogSortOldest'
  | 'lifeLogSortTitle'
  | 'lifeLogSortStatus'
  | 'lifeLogSortHighest'
  | 'lifeLogSortInOrder'
  | 'lifeLogSortEarliest'
  | 'lifeLogItemRepeat'
  | 'lifeLogItemRepeatNever'
  | 'lifeLogItemRepeatWeek'
  | 'lifeLogItemRepeatMonth'
  | 'lifeLogItemRepeatYear'
  | 'lifeLogItemRepeatUntil'
  | 'lifeLogItemRepeatNeedsDay'
  | 'lifeLogItemRepeatUntilInvalid'
  | 'lifeLogSearch'
  | 'lifeLogItemsNoneFound'
  | 'lifeLogViewRecords'
  | 'lifeLogRecordsBestOf'
  | 'lifeLogRecordsForEach'
  | 'lifeLogRecordsWholeLog'
  | 'lifeLogRecordsBest'
  | 'lifeLogRecordsLatest'
  | 'lifeLogRecordsChange'
  | 'lifeLogRecordsItems'
  | 'lifeLogRecordsOf'
  | 'lifeLogRecordsOfEach'
  | 'lifeLogRecordsNone'
  | 'lifeLogRecordsNoField'
  | 'lifeLogRecordsAverage'
  | 'lifeLogRecordsVolume'
  | 'lifeLogItemTags'
  | 'lifeLogItemTagsPlaceholder'
  | 'lifeLogAutoTagAdded_one'
  | 'lifeLogAutoTagAdded_other'
  | 'lifeLogAutoTagNone'
  | 'lifeLogOnly'
  | 'lifeLogOnlyAll'
  | 'lifeLogViewTimeline'
  | 'lifeLogTimelineUndated_one'
  | 'lifeLogTimelineUndated_other'
  | 'lifeLogSavedViews'
  | 'lifeLogSavedViewSave'
  | 'lifeLogSavedViewName'
  | 'lifeLogSavedViewPlaceholder'
  | 'lifeLogSavedViewNameRequired'
  | 'lifeLogSavedViewLimit'
  | 'lifeLogSavedViewRemove';

export const lifeLogCalendarTranslations: Record<Language, Record<LifeLogCalendarTranslationKey, string>> = {
  en: {
    lifeLogViewCalendar: 'Calendar',
    lifeLogCalendarMove: 'Choose the month',
    lifeLogCalendarEarlier: 'Earlier month',
    lifeLogCalendarLater: 'Later month',
    lifeLogCalendarThisMonth: 'This month',
    lifeLogCalendarUndated_one: '{count} item has no day, so it is not on the calendar.',
    lifeLogCalendarUndated_other: '{count} items have no day, so they are not on the calendar.',
    lifeLogSort: 'Sort by',
    lifeLogSortNewest: 'Newest first',
    lifeLogSortOldest: 'Oldest first',
    lifeLogSortTitle: 'Title, A to Z',
    lifeLogSortStatus: 'Status',
    lifeLogSortHighest: '{field}, highest first',
    lifeLogSortInOrder: '{field}, in order',
    lifeLogSortEarliest: '{field}, earliest first',
    lifeLogItemRepeat: 'Repeats',
    lifeLogItemRepeatNever: 'Never',
    lifeLogItemRepeatWeek: 'Every week',
    lifeLogItemRepeatMonth: 'Every month',
    lifeLogItemRepeatYear: 'Every year',
    lifeLogItemRepeatUntil: 'Until (optional)',
    lifeLogItemRepeatNeedsDay: 'A repeating item needs the day it happened.',
    lifeLogItemRepeatUntilInvalid: 'The last day comes on or after the day it happened.',
    lifeLogSearch: 'Search',
    lifeLogItemsNoneFound: 'No item matches this search.',
    lifeLogViewRecords: 'Records',
    lifeLogRecordsBestOf: 'Best of',
    lifeLogRecordsForEach: 'For each',
    lifeLogRecordsWholeLog: 'The whole log',
    lifeLogRecordsBest: 'Best',
    lifeLogRecordsLatest: 'Latest',
    lifeLogRecordsChange: 'Since the first',
    lifeLogRecordsItems: 'Items',
    lifeLogRecordsOf: 'Records of {field}',
    lifeLogRecordsOfEach: 'Records of {field} for each {by}',
    lifeLogRecordsNone: 'No item has a day and a {field} yet.',
    lifeLogRecordsNoField: "Add a number, an amount or a rating field to see the log's records.",
    lifeLogRecordsAverage: 'Average',
    lifeLogRecordsVolume: 'Volume ({fields})',
    lifeLogItemTags: 'Tags',
    lifeLogItemTagsPlaceholder: 'Add a tag',
    lifeLogAutoTagAdded_one: '{count} suggested tag added.',
    lifeLogAutoTagAdded_other: '{count} suggested tags added.',
    lifeLogAutoTagNone: 'No new tag suggested.',
    lifeLogOnly: 'Only',
    lifeLogOnlyAll: 'Every value',
    lifeLogViewTimeline: 'Timeline',
    lifeLogTimelineUndated_one: '{count} item has no day, so it is not on the timeline.',
    lifeLogTimelineUndated_other: '{count} items have no day, so they are not on the timeline.',
    lifeLogSavedViews: 'Saved views',
    lifeLogSavedViewSave: 'Save view',
    lifeLogSavedViewName: 'View name',
    lifeLogSavedViewPlaceholder: 'e.g. Asia wishlist',
    lifeLogSavedViewNameRequired: 'Give this view a name.',
    lifeLogSavedViewLimit: 'At most {limit} saved views per log.',
    lifeLogSavedViewRemove: 'Remove saved view {name}',
  },
  fr: {
    lifeLogViewCalendar: 'Calendrier',
    lifeLogCalendarMove: 'Choisir le mois',
    lifeLogCalendarEarlier: 'Mois précédent',
    lifeLogCalendarLater: 'Mois suivant',
    lifeLogCalendarThisMonth: 'Ce mois-ci',
    lifeLogCalendarUndated_one: '{count} élément n’a pas de jour : il n’est pas sur le calendrier.',
    lifeLogCalendarUndated_other: '{count} éléments n’ont pas de jour : ils ne sont pas sur le calendrier.',
    lifeLogSort: 'Trier par',
    lifeLogSortNewest: 'Plus récents d’abord',
    lifeLogSortOldest: 'Plus anciens d’abord',
    lifeLogSortTitle: 'Titre, de A à Z',
    lifeLogSortStatus: 'Statut',
    lifeLogSortHighest: '{field}, du plus haut',
    lifeLogSortInOrder: '{field}, dans l’ordre',
    lifeLogSortEarliest: '{field}, du plus tôt',
    lifeLogItemRepeat: 'Se répète',
    lifeLogItemRepeatNever: 'Jamais',
    lifeLogItemRepeatWeek: 'Chaque semaine',
    lifeLogItemRepeatMonth: 'Chaque mois',
    lifeLogItemRepeatYear: 'Chaque année',
    lifeLogItemRepeatUntil: 'Jusqu’au (facultatif)',
    lifeLogItemRepeatNeedsDay: 'Un élément qui se répète a besoin du jour où il a eu lieu.',
    lifeLogItemRepeatUntilInvalid: 'Le dernier jour tombe le jour où il a eu lieu ou après.',
    lifeLogSearch: 'Rechercher',
    lifeLogItemsNoneFound: 'Aucun élément ne correspond à cette recherche.',
    lifeLogViewRecords: 'Records',
    lifeLogRecordsBestOf: 'Le meilleur de',
    lifeLogRecordsForEach: 'Pour chaque',
    lifeLogRecordsWholeLog: 'Tout le carnet',
    lifeLogRecordsBest: 'Meilleur',
    lifeLogRecordsLatest: 'Dernier',
    lifeLogRecordsChange: 'Depuis le premier',
    lifeLogRecordsItems: 'Éléments',
    lifeLogRecordsOf: 'Records de {field}',
    lifeLogRecordsOfEach: 'Records de {field} pour chaque {by}',
    lifeLogRecordsNone: 'Aucun élément n’a encore de jour et de {field}.',
    lifeLogRecordsNoField: 'Ajoutez un champ nombre, montant ou note pour voir les records du carnet.',
    lifeLogRecordsAverage: 'Moyenne',
    lifeLogRecordsVolume: 'Volume ({fields})',
    lifeLogItemTags: 'Tags',
    lifeLogItemTagsPlaceholder: 'Ajouter un tag',
    lifeLogAutoTagAdded_one: '{count} tag suggéré ajouté.',
    lifeLogAutoTagAdded_other: '{count} tags suggérés ajoutés.',
    lifeLogAutoTagNone: 'Aucun nouveau tag suggéré.',
    lifeLogOnly: 'Seulement',
    lifeLogOnlyAll: 'Toutes les valeurs',
    lifeLogViewTimeline: 'Frise',
    lifeLogTimelineUndated_one: '{count} élément n’a pas de jour : il n’est pas sur la frise.',
    lifeLogTimelineUndated_other: '{count} éléments n’ont pas de jour : ils ne sont pas sur la frise.',
    lifeLogSavedViews: 'Vues enregistrées',
    lifeLogSavedViewSave: 'Enregistrer la vue',
    lifeLogSavedViewName: 'Nom de la vue',
    lifeLogSavedViewPlaceholder: 'ex. Envies en Asie',
    lifeLogSavedViewNameRequired: 'Donnez un nom à cette vue.',
    lifeLogSavedViewLimit: 'Au plus {limit} vues enregistrées par carnet.',
    lifeLogSavedViewRemove: 'Supprimer la vue enregistrée {name}',
  },
  es: {
    lifeLogViewCalendar: 'Calendario',
    lifeLogCalendarMove: 'Elegir el mes',
    lifeLogCalendarEarlier: 'Mes anterior',
    lifeLogCalendarLater: 'Mes siguiente',
    lifeLogCalendarThisMonth: 'Este mes',
    lifeLogCalendarUndated_one: '{count} elemento no tiene día, así que no está en el calendario.',
    lifeLogCalendarUndated_other: '{count} elementos no tienen día, así que no están en el calendario.',
    lifeLogSort: 'Ordenar por',
    lifeLogSortNewest: 'Más recientes primero',
    lifeLogSortOldest: 'Más antiguos primero',
    lifeLogSortTitle: 'Título, de la A a la Z',
    lifeLogSortStatus: 'Estado',
    lifeLogSortHighest: '{field}, de mayor a menor',
    lifeLogSortInOrder: '{field}, en orden',
    lifeLogSortEarliest: '{field}, del más temprano',
    lifeLogItemRepeat: 'Se repite',
    lifeLogItemRepeatNever: 'Nunca',
    lifeLogItemRepeatWeek: 'Cada semana',
    lifeLogItemRepeatMonth: 'Cada mes',
    lifeLogItemRepeatYear: 'Cada año',
    lifeLogItemRepeatUntil: 'Hasta el (opcional)',
    lifeLogItemRepeatNeedsDay: 'Un elemento que se repite necesita el día en que ocurrió.',
    lifeLogItemRepeatUntilInvalid: 'El último día es el día en que ocurrió o después.',
    lifeLogSearch: 'Buscar',
    lifeLogItemsNoneFound: 'Ningún elemento coincide con esta búsqueda.',
    lifeLogViewRecords: 'Récords',
    lifeLogRecordsBestOf: 'Lo mejor de',
    lifeLogRecordsForEach: 'Para cada',
    lifeLogRecordsWholeLog: 'Todo el registro',
    lifeLogRecordsBest: 'Mejor',
    lifeLogRecordsLatest: 'Último',
    lifeLogRecordsChange: 'Desde el primero',
    lifeLogRecordsItems: 'Elementos',
    lifeLogRecordsOf: 'Récords de {field}',
    lifeLogRecordsOfEach: 'Récords de {field} para cada {by}',
    lifeLogRecordsNone: 'Ningún elemento tiene aún día y {field}.',
    lifeLogRecordsNoField: 'Añade un campo de número, importe o valoración para ver los récords del registro.',
    lifeLogRecordsAverage: 'Media',
    lifeLogRecordsVolume: 'Volumen ({fields})',
    lifeLogItemTags: 'Etiquetas',
    lifeLogItemTagsPlaceholder: 'Añadir una etiqueta',
    lifeLogAutoTagAdded_one: '{count} etiqueta sugerida añadida.',
    lifeLogAutoTagAdded_other: '{count} etiquetas sugeridas añadidas.',
    lifeLogAutoTagNone: 'No se ha sugerido ninguna etiqueta nueva.',
    lifeLogOnly: 'Solo',
    lifeLogOnlyAll: 'Todos los valores',
    lifeLogViewTimeline: 'Línea de tiempo',
    lifeLogTimelineUndated_one: '{count} elemento no tiene día, así que no está en la línea de tiempo.',
    lifeLogTimelineUndated_other: '{count} elementos no tienen día, así que no están en la línea de tiempo.',
    lifeLogSavedViews: 'Vistas guardadas',
    lifeLogSavedViewSave: 'Guardar vista',
    lifeLogSavedViewName: 'Nombre de la vista',
    lifeLogSavedViewPlaceholder: 'p. ej. Deseos en Asia',
    lifeLogSavedViewNameRequired: 'Ponle un nombre a esta vista.',
    lifeLogSavedViewLimit: 'Como máximo {limit} vistas guardadas por registro.',
    lifeLogSavedViewRemove: 'Quitar la vista guardada {name}',
  },
};
