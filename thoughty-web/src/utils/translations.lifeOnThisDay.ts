import type { Language } from './translations';

/** Life tracking in Highlights' on this day and upcoming appointment/plan reminders (ADR 0029). */
export type LifeOnThisDayTranslationKey =
  | 'lifeOnThisDayTitle'
  | 'lifeOnThisDayDays'
  | 'lifeOnThisDayValues'
  | 'lifeUpcomingTitle'
  | 'lifeUpcomingToday'
  | 'lifeUpcomingTomorrow'
  | 'lifeUpcomingInDays'
  | 'lifeUpcomingMarkDone'
  | 'lifeUpcomingMarkedDone';

export const lifeOnThisDayTranslations: Record<Language, Record<LifeOnThisDayTranslationKey, string>> = {
  en: {
    lifeOnThisDayTitle: 'On this day in Life tracking',
    lifeOnThisDayDays: '{first} to {last}',
    lifeOnThisDayValues: 'What you recorded',
    lifeUpcomingTitle: 'Upcoming appointments & plans',
    lifeUpcomingToday: 'Today',
    lifeUpcomingTomorrow: 'Tomorrow',
    lifeUpcomingInDays: 'In {days} days',
    lifeUpcomingMarkDone: 'Mark done',
    lifeUpcomingMarkedDone: '{title} marked done.',
  },
  fr: {
    lifeOnThisDayTitle: 'Ce jour-là dans votre suivi de vie',
    lifeOnThisDayDays: 'du {first} au {last}',
    lifeOnThisDayValues: 'Ce que vous avez noté',
    lifeUpcomingTitle: 'Rendez-vous et projets à venir',
    lifeUpcomingToday: 'Aujourd’hui',
    lifeUpcomingTomorrow: 'Demain',
    lifeUpcomingInDays: 'Dans {days} jours',
    lifeUpcomingMarkDone: 'Marquer fait',
    lifeUpcomingMarkedDone: '« {title} » marqué comme fait.',
  },
  es: {
    lifeOnThisDayTitle: 'Un día como hoy en tu seguimiento vital',
    lifeOnThisDayDays: 'del {first} al {last}',
    lifeOnThisDayValues: 'Lo que registraste',
    lifeUpcomingTitle: 'Citas y planes próximos',
    lifeUpcomingToday: 'Hoy',
    lifeUpcomingTomorrow: 'Mañana',
    lifeUpcomingInDays: 'En {days} días',
    lifeUpcomingMarkDone: 'Marcar hecho',
    lifeUpcomingMarkedDone: '«{title}» marcado como hecho.',
  },
};
