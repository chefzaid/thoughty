import type { Language } from './translations';

/**
 * Life tracking slice 12: habits and their gentle streaks, the typical week program beside what happened, and a metric's target, habit and planned days in its form.
 */
export type LifeHabitsTranslationKey =
  | 'lifeHabitsSection'
  | 'lifeHabitsEmpty'
  | 'lifeHabitDoneToday'
  | 'lifeHabitDoneWeek'
  | 'lifeHabitCheckNamed'
  | 'lifeHabitStreakDays_one'
  | 'lifeHabitStreakDays_other'
  | 'lifeHabitStreakWeeks_one'
  | 'lifeHabitStreakWeeks_other'
  | 'lifeHabitOpenToday'
  | 'lifeHabitOpenWeek'
  | 'lifeHabitRecent'
  | 'lifeHabitMark_done'
  | 'lifeHabitMark_notDone'
  | 'lifeHabitMark_skipped'
  | 'lifeHabitMark_outside'
  | 'lifeHabitChecked'
  | 'lifeHabitUnchecked'
  | 'lifeHabitOutside'
  | 'lifeProgramSection'
  | 'lifeProgramIntro'
  | 'lifeProgramEmpty'
  | 'lifeProgramDay'
  | 'lifeProgramPlanned'
  | 'lifeProgramNothing'
  | 'lifeProgramThisWeek'
  | 'lifeProgramDay_done'
  | 'lifeProgramDay_notDone'
  | 'lifeProgramDay_planned'
  | 'lifeProgramDay_extra'
  | 'lifeProgramDayCell'
  | 'lifeProgramPeriods'
  | 'lifeProgramCell'
  | 'lifeProgramCellNone'
  | 'lifeMetricGoalsLegend'
  | 'lifeMetricTarget'
  | 'lifeMetricTargetHelp_higher'
  | 'lifeMetricTargetHelp_lower'
  | 'lifeMetricTargetInvalid'
  | 'lifeMetricHabit'
  | 'lifeMetricPlannedDays'
  | 'lifeMetricPlannedDaysHelp_daily'
  | 'lifeMetricPlannedDaysHelp_count'
  | 'lifeMetricTargetSummary'
  | 'lifeMetricHabitSummary'
  | 'lifeScoresTargetMet_one'
  | 'lifeScoresTargetMet_other'
  | 'lifeMetricPlanSummary';

export const lifeHabitsTranslations: Record<Language, Record<LifeHabitsTranslationKey, string>> = {
  en: {
    lifeHabitsSection: 'Habits',
    lifeHabitsEmpty: 'No habit yet. Make a daily or weekly yes or no metric a habit in its settings, and check it off here.',
    lifeHabitDoneToday: 'Done today',
    lifeHabitDoneWeek: 'Done this week',
    lifeHabitCheckNamed: '{name}: {done}',
    lifeHabitStreakDays_one: '{count} day in a row',
    lifeHabitStreakDays_other: '{count} days in a row',
    lifeHabitStreakWeeks_one: '{count} week in a row',
    lifeHabitStreakWeeks_other: '{count} weeks in a row',
    lifeHabitOpenToday: 'Today is still open.',
    lifeHabitOpenWeek: 'This week is still open.',
    lifeHabitRecent: 'Recently',
    lifeHabitMark_done: '{period}: done',
    lifeHabitMark_notDone: '{period}: not checked off',
    lifeHabitMark_skipped: '{period}: does not apply',
    lifeHabitMark_outside: '{period}: not tracked',
    lifeHabitChecked: 'Checked off: {name}.',
    lifeHabitUnchecked: 'Check taken back: {name}.',
    lifeHabitOutside: 'Not tracked now',
    lifeProgramSection: 'Week program',
    lifeProgramIntro: 'Your typical week, from the days each metric is planned on, beside what happened.',
    lifeProgramEmpty: 'No program yet. Plan a daily yes or no, or a number of days such as lifting days, on days of the week in its settings.',
    lifeProgramDay: 'Day',
    lifeProgramPlanned: 'Planned',
    lifeProgramNothing: 'Nothing planned',
    lifeProgramThisWeek: 'This week',
    lifeProgramDay_done: 'done',
    lifeProgramDay_notDone: 'not done',
    lifeProgramDay_planned: 'planned',
    lifeProgramDay_extra: 'done, not planned',
    lifeProgramDayCell: '{day}: {state}',
    lifeProgramPeriods: 'Planned and done',
    lifeProgramCell: '{done} of {planned}',
    lifeProgramCellNone: '{planned} planned',
    lifeMetricGoalsLegend: 'Goals and habits',
    lifeMetricTarget: 'Target',
    lifeMetricTargetHelp_higher: 'Each period aims for at least this.',
    lifeMetricTargetHelp_lower: 'Each period aims for at most this.',
    lifeMetricTargetInvalid: 'Type the target as a number.',
    lifeMetricHabit: 'A habit: check it off on the goals page, with its streak',
    lifeMetricPlannedDays: 'Planned in your typical week on',
    lifeMetricPlannedDaysHelp_daily: 'Yes is planned on these days.',
    lifeMetricPlannedDaysHelp_count: 'Each period plans as many days as it holds of these days of the week.',
    lifeMetricTargetSummary: 'Target: {comparison} {target}',
    lifeMetricHabitSummary: 'Habit',
    lifeScoresTargetMet_one: '{target}, met in {met} of {count} period',
    lifeScoresTargetMet_other: '{target}, met in {met} of {count} periods',
    lifeMetricPlanSummary: 'Planned on {days}',
  },
  fr: {
    lifeHabitsSection: 'Habitudes',
    lifeHabitsEmpty: 'Aucune habitude pour l’instant. Faites d’un indicateur oui ou non quotidien ou hebdomadaire une habitude dans ses réglages, et cochez-la ici.',
    lifeHabitDoneToday: 'Fait aujourd’hui',
    lifeHabitDoneWeek: 'Fait cette semaine',
    lifeHabitCheckNamed: '{name} : {done}',
    lifeHabitStreakDays_one: '{count} jour d’affilée',
    lifeHabitStreakDays_other: '{count} jours d’affilée',
    lifeHabitStreakWeeks_one: '{count} semaine d’affilée',
    lifeHabitStreakWeeks_other: '{count} semaines d’affilée',
    lifeHabitOpenToday: 'Aujourd’hui est encore ouvert.',
    lifeHabitOpenWeek: 'Cette semaine est encore ouverte.',
    lifeHabitRecent: 'Récemment',
    lifeHabitMark_done: '{period} : fait',
    lifeHabitMark_notDone: '{period} : non coché',
    lifeHabitMark_skipped: '{period} : sans objet',
    lifeHabitMark_outside: '{period} : non suivi',
    lifeHabitChecked: 'Coché : {name}.',
    lifeHabitUnchecked: 'Coche retirée : {name}.',
    lifeHabitOutside: 'Non suivi en ce moment',
    lifeProgramSection: 'Programme de la semaine',
    lifeProgramIntro: 'Votre semaine type, d’après les jours prévus pour chaque indicateur, à côté de ce qui s’est passé.',
    lifeProgramEmpty: 'Aucun programme pour l’instant. Prévoyez un oui ou non quotidien, ou un nombre de jours comme les jours de musculation, sur des jours de la semaine dans ses réglages.',
    lifeProgramDay: 'Jour',
    lifeProgramPlanned: 'Prévu',
    lifeProgramNothing: 'Rien de prévu',
    lifeProgramThisWeek: 'Cette semaine',
    lifeProgramDay_done: 'fait',
    lifeProgramDay_notDone: 'pas fait',
    lifeProgramDay_planned: 'prévu',
    lifeProgramDay_extra: 'fait, non prévu',
    lifeProgramDayCell: '{day} : {state}',
    lifeProgramPeriods: 'Prévu et fait',
    lifeProgramCell: '{done} sur {planned}',
    lifeProgramCellNone: '{planned} prévus',
    lifeMetricGoalsLegend: 'Objectifs et habitudes',
    lifeMetricTarget: 'Cible',
    lifeMetricTargetHelp_higher: 'Chaque période vise au moins cette valeur.',
    lifeMetricTargetHelp_lower: 'Chaque période vise au plus cette valeur.',
    lifeMetricTargetInvalid: 'Saisissez la cible sous forme de nombre.',
    lifeMetricHabit: 'Une habitude : cochez-la sur la page des objectifs, avec sa série',
    lifeMetricPlannedDays: 'Prévu dans votre semaine type le',
    lifeMetricPlannedDaysHelp_daily: 'Oui est prévu ces jours-là.',
    lifeMetricPlannedDaysHelp_count: 'Chaque période prévoit autant de jours qu’elle compte de ces jours de la semaine.',
    lifeMetricTargetSummary: 'Cible : {comparison} {target}',
    lifeMetricHabitSummary: 'Habitude',
    lifeScoresTargetMet_one: '{target}, atteinte {met} fois sur {count} période',
    lifeScoresTargetMet_other: '{target}, atteinte {met} fois sur {count} périodes',
    lifeMetricPlanSummary: 'Prévu le {days}',
  },
  es: {
    lifeHabitsSection: 'Hábitos',
    lifeHabitsEmpty: 'Aún no hay hábitos. Haz de un indicador de sí o no diario o semanal un hábito en sus ajustes, y márcalo aquí.',
    lifeHabitDoneToday: 'Hecho hoy',
    lifeHabitDoneWeek: 'Hecho esta semana',
    lifeHabitCheckNamed: '{name}: {done}',
    lifeHabitStreakDays_one: '{count} día seguido',
    lifeHabitStreakDays_other: '{count} días seguidos',
    lifeHabitStreakWeeks_one: '{count} semana seguida',
    lifeHabitStreakWeeks_other: '{count} semanas seguidas',
    lifeHabitOpenToday: 'Hoy sigue abierto.',
    lifeHabitOpenWeek: 'Esta semana sigue abierta.',
    lifeHabitRecent: 'Recientemente',
    lifeHabitMark_done: '{period}: hecho',
    lifeHabitMark_notDone: '{period}: sin marcar',
    lifeHabitMark_skipped: '{period}: no aplica',
    lifeHabitMark_outside: '{period}: sin seguimiento',
    lifeHabitChecked: 'Marcado: {name}.',
    lifeHabitUnchecked: 'Marca retirada: {name}.',
    lifeHabitOutside: 'Sin seguimiento ahora',
    lifeProgramSection: 'Programa de la semana',
    lifeProgramIntro: 'Tu semana tipo, según los días planificados para cada indicador, junto a lo que pasó.',
    lifeProgramEmpty: 'Aún no hay programa. Planifica un sí o no diario, o un número de días como los días de pesas, en días de la semana en sus ajustes.',
    lifeProgramDay: 'Día',
    lifeProgramPlanned: 'Planificado',
    lifeProgramNothing: 'Nada planificado',
    lifeProgramThisWeek: 'Esta semana',
    lifeProgramDay_done: 'hecho',
    lifeProgramDay_notDone: 'no hecho',
    lifeProgramDay_planned: 'planificado',
    lifeProgramDay_extra: 'hecho, no planificado',
    lifeProgramDayCell: '{day}: {state}',
    lifeProgramPeriods: 'Planificado y hecho',
    lifeProgramCell: '{done} de {planned}',
    lifeProgramCellNone: '{planned} planificados',
    lifeMetricGoalsLegend: 'Objetivos y hábitos',
    lifeMetricTarget: 'Meta',
    lifeMetricTargetHelp_higher: 'Cada periodo apunta al menos a este valor.',
    lifeMetricTargetHelp_lower: 'Cada periodo apunta como máximo a este valor.',
    lifeMetricTargetInvalid: 'Escribe la meta como un número.',
    lifeMetricHabit: 'Un hábito: márcalo en la página de objetivos, con su racha',
    lifeMetricPlannedDays: 'Planificado en tu semana tipo el',
    lifeMetricPlannedDaysHelp_daily: 'Se planifica sí en estos días.',
    lifeMetricPlannedDaysHelp_count: 'Cada periodo planifica tantos días como contenga de estos días de la semana.',
    lifeMetricTargetSummary: 'Meta: {comparison} {target}',
    lifeMetricHabitSummary: 'Hábito',
    lifeScoresTargetMet_one: '{target}, alcanzada {met} de {count} periodo',
    lifeScoresTargetMet_other: '{target}, alcanzada {met} de {count} periodos',
    lifeMetricPlanSummary: 'Planificado el {days}',
  },
};
