import type { Language } from './translations';

/** Profile › Time and calendar (ADR 0030), and the note the reminders give about the zone they follow. */
export type WritersCalendarTranslationKey =
  | 'writersCalendarTitle'
  | 'writersCalendarIntro'
  | 'writersCalendarTimeZone'
  | 'writersCalendarFollowDevice'
  | 'writersCalendarChooseZone'
  | 'writersCalendarZoneSearch'
  | 'writersCalendarZoneHint'
  | 'writersCalendarZoneUnknown'
  | 'writersCalendarWeekStart'
  | 'writersCalendarWeekStartDevice'
  | 'writersCalendarWeeksNote'
  | 'writersCalendarInUse'
  | 'writersCalendarSave'
  | 'writersCalendarSaved'
  | 'writersCalendarLoadFailed'
  | 'writersCalendarSaveFailed'
  | 'reminderTimeZoneNote';

export const writersCalendarTranslations: Record<Language, Record<WritersCalendarTranslationKey, string>> = {
  en: {
    writersCalendarTitle: 'Time and calendar',
    writersCalendarIntro:
      'Your day and your weeks. The journal’s today, Life tracking’s periods and check-in, your writing goals and every reminder follow them.',
    writersCalendarTimeZone: 'Time zone',
    writersCalendarFollowDevice: 'This device’s time zone ({zone})',
    writersCalendarChooseZone: 'Another time zone',
    writersCalendarZoneSearch: 'Search time zones',
    writersCalendarZoneHint: 'Type a city or region, such as Tokyo or America/New_York, then pick it from the list.',
    writersCalendarZoneUnknown: 'Pick a time zone from the list.',
    writersCalendarWeekStart: 'Week starts on',
    writersCalendarWeekStartDevice: 'This device’s first day ({day})',
    writersCalendarWeeksNote:
      'Changing the first day of the week moves each weekly Life tracking value, and its notes, to the new week that shares most of its days.',
    writersCalendarInUse: 'In use: {zone}, weeks from {day}.',
    writersCalendarSave: 'Save time and calendar',
    writersCalendarSaved: 'Time and calendar saved.',
    writersCalendarLoadFailed: 'Your time zone and week start could not be loaded.',
    writersCalendarSaveFailed: 'Your time zone and week start could not be saved.',
    reminderTimeZoneNote: 'Times are in your time zone, {zone}, set in Profile under Time and calendar.',
  },
  fr: {
    writersCalendarTitle: 'Heure et calendrier',
    writersCalendarIntro:
      'Votre journée et vos semaines. L’aujourd’hui du journal, les périodes et le point du suivi de vie, vos objectifs d’écriture et chaque rappel les suivent.',
    writersCalendarTimeZone: 'Fuseau horaire',
    writersCalendarFollowDevice: 'Le fuseau horaire de cet appareil ({zone})',
    writersCalendarChooseZone: 'Un autre fuseau horaire',
    writersCalendarZoneSearch: 'Rechercher un fuseau horaire',
    writersCalendarZoneHint: 'Tapez une ville ou une région, comme Tokyo ou America/New_York, puis choisissez-la dans la liste.',
    writersCalendarZoneUnknown: 'Choisissez un fuseau horaire dans la liste.',
    writersCalendarWeekStart: 'La semaine commence le',
    writersCalendarWeekStartDevice: 'Le premier jour de cet appareil ({day})',
    writersCalendarWeeksNote:
      'Changer le premier jour de la semaine déplace chaque valeur hebdomadaire du suivi de vie, et ses notes, vers la nouvelle semaine qui partage le plus de jours avec elle.',
    writersCalendarInUse: 'En usage : {zone}, semaines à partir du {day}.',
    writersCalendarSave: 'Enregistrer l’heure et le calendrier',
    writersCalendarSaved: 'Heure et calendrier enregistrés.',
    writersCalendarLoadFailed: 'Votre fuseau horaire et votre début de semaine n’ont pas pu être chargés.',
    writersCalendarSaveFailed: 'Votre fuseau horaire et votre début de semaine n’ont pas pu être enregistrés.',
    reminderTimeZoneNote: 'Les heures sont celles de votre fuseau horaire, {zone}, réglé dans le profil sous Heure et calendrier.',
  },
  es: {
    writersCalendarTitle: 'Hora y calendario',
    writersCalendarIntro:
      'Tu día y tus semanas. El hoy del diario, los periodos y el repaso del seguimiento vital, tus objetivos de escritura y cada recordatorio los siguen.',
    writersCalendarTimeZone: 'Zona horaria',
    writersCalendarFollowDevice: 'La zona horaria de este dispositivo ({zone})',
    writersCalendarChooseZone: 'Otra zona horaria',
    writersCalendarZoneSearch: 'Buscar zonas horarias',
    writersCalendarZoneHint: 'Escribe una ciudad o región, como Tokyo o America/New_York, y elígela de la lista.',
    writersCalendarZoneUnknown: 'Elige una zona horaria de la lista.',
    writersCalendarWeekStart: 'La semana empieza el',
    writersCalendarWeekStartDevice: 'El primer día de este dispositivo ({day})',
    writersCalendarWeeksNote:
      'Cambiar el primer día de la semana mueve cada valor semanal del seguimiento vital, y sus notas, a la nueva semana que comparte más días con él.',
    writersCalendarInUse: 'En uso: {zone}, semanas desde el {day}.',
    writersCalendarSave: 'Guardar hora y calendario',
    writersCalendarSaved: 'Hora y calendario guardados.',
    writersCalendarLoadFailed: 'No se pudieron cargar tu zona horaria y tu inicio de semana.',
    writersCalendarSaveFailed: 'No se pudieron guardar tu zona horaria y tu inicio de semana.',
    reminderTimeZoneNote: 'Las horas son las de tu zona horaria, {zone}, configurada en el perfil en Hora y calendario.',
  },
};
