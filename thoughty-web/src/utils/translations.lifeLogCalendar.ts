import type { Language } from './translations';

/** A log's calendar view (ADR 0029 › Logs): its items on the days they covered, a month at a time. */
export type LifeLogCalendarTranslationKey =
  | 'lifeLogViewCalendar'
  | 'lifeLogCalendarMove'
  | 'lifeLogCalendarEarlier'
  | 'lifeLogCalendarLater'
  | 'lifeLogCalendarThisMonth'
  | 'lifeLogCalendarUndated_one'
  | 'lifeLogCalendarUndated_other';

export const lifeLogCalendarTranslations: Record<Language, Record<LifeLogCalendarTranslationKey, string>> = {
  en: {
    lifeLogViewCalendar: 'Calendar',
    lifeLogCalendarMove: 'Choose the month',
    lifeLogCalendarEarlier: 'Earlier month',
    lifeLogCalendarLater: 'Later month',
    lifeLogCalendarThisMonth: 'This month',
    lifeLogCalendarUndated_one: '{count} item has no day, so it is not on the calendar.',
    lifeLogCalendarUndated_other: '{count} items have no day, so they are not on the calendar.',
  },
  fr: {
    lifeLogViewCalendar: 'Calendrier',
    lifeLogCalendarMove: 'Choisir le mois',
    lifeLogCalendarEarlier: 'Mois précédent',
    lifeLogCalendarLater: 'Mois suivant',
    lifeLogCalendarThisMonth: 'Ce mois-ci',
    lifeLogCalendarUndated_one: '{count} élément n’a pas de jour : il n’est pas sur le calendrier.',
    lifeLogCalendarUndated_other: '{count} éléments n’ont pas de jour : ils ne sont pas sur le calendrier.',
  },
  es: {
    lifeLogViewCalendar: 'Calendario',
    lifeLogCalendarMove: 'Elegir el mes',
    lifeLogCalendarEarlier: 'Mes anterior',
    lifeLogCalendarLater: 'Mes siguiente',
    lifeLogCalendarThisMonth: 'Este mes',
    lifeLogCalendarUndated_one: '{count} elemento no tiene día, así que no está en el calendario.',
    lifeLogCalendarUndated_other: '{count} elementos no tienen día, así que no están en el calendario.',
  },
};
