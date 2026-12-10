import type { Language } from './translations';

/** A log's calendar view (ADR 0029 › Logs), its items on the days they covered a month at a time, and sorting its items. */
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
  | 'lifeLogSortEarliest';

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
  },
};
