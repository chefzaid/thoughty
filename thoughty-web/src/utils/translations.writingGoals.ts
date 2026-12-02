import type { Language } from './translations';

/** Writing goals per diary: the diary manager's goal field and their progress in the statistics. */
export type WritingGoalsTranslationKey =
  | "diaryGoal"
  | "diaryGoalNone"
  | "diaryGoalTypeEntriesPerWeek"
  | "diaryGoalTypeWordsPerDay"
  | "diaryGoalTarget"
  | "diaryGoalTargetRange"
  | "diaryGoalSummary"
  | "diaryGoalEntriesPerWeek_one"
  | "diaryGoalEntriesPerWeek_other"
  | "diaryGoalWordsPerDay_one"
  | "diaryGoalWordsPerDay_other"
  | "statsGoalProgressWeek_one"
  | "statsGoalProgressWeek_other"
  | "statsGoalProgressDay_one"
  | "statsGoalProgressDay_other"
  | "statsGoalMetWeek"
  | "statsGoalMetDay"
  | "statsGoalStreakWeeks_one"
  | "statsGoalStreakWeeks_other"
  | "statsGoalStreakDays_one"
  | "statsGoalStreakDays_other"
  | "statsGoalBestWeeks_one"
  | "statsGoalBestWeeks_other"
  | "statsGoalBestDays_one"
  | "statsGoalBestDays_other"
  | "statsGoalNone"
  | "statsGoalPerDiary"
  | "statsGoalPickDiary"
  | "statsGoalManage"
  | "statsHeatmapGoalDayMet"
  | "statsHeatmapGoalDayMissed"
  | "statsHeatmapGoalDayPending"
  | "statsHeatmapGoalWeekMet"
  | "statsHeatmapGoalWeekMissed"
  | "statsHeatmapGoalWeekPending"
  | "statsHeatmapGoalLegendDay"
  | "statsHeatmapGoalLegendWeek";

export const writingGoalsTranslations: Record<Language, Record<WritingGoalsTranslationKey, string>> = {
  en: {
    diaryGoal: "Writing goal",
    diaryGoalNone: "No goal",
    diaryGoalTypeEntriesPerWeek: "Entries per week",
    diaryGoalTypeWordsPerDay: "Words per day",
    diaryGoalTarget: "Goal target",
    diaryGoalTargetRange: "Enter a whole number from {min} to {max} for the writing goal.",
    diaryGoalSummary: "Goal: {goal}",
    diaryGoalEntriesPerWeek_one: "{count} entry a week",
    diaryGoalEntriesPerWeek_other: "{count} entries a week",
    diaryGoalWordsPerDay_one: "{count} word a day",
    diaryGoalWordsPerDay_other: "{count} words a day",
    statsGoalProgressWeek_one: "{progress} of {count} entry this week",
    statsGoalProgressWeek_other: "{progress} of {count} entries this week",
    statsGoalProgressDay_one: "{progress} of {count} word today",
    statsGoalProgressDay_other: "{progress} of {count} words today",
    statsGoalMetWeek: "Goal met this week",
    statsGoalMetDay: "Goal met today",
    statsGoalStreakWeeks_one: "Streak: {count} week",
    statsGoalStreakWeeks_other: "Streak: {count} weeks",
    statsGoalStreakDays_one: "Streak: {count} day",
    statsGoalStreakDays_other: "Streak: {count} days",
    statsGoalBestWeeks_one: "Best: {count} week",
    statsGoalBestWeeks_other: "Best: {count} weeks",
    statsGoalBestDays_one: "Best: {count} day",
    statsGoalBestDays_other: "Best: {count} days",
    statsGoalNone: "This diary has no writing goal yet.",
    statsGoalPerDiary: "Writing goals are set per diary, and none has one yet.",
    statsGoalPickDiary: "Writing goals are set per diary. Pick one to see its goal on the activity map.",
    statsGoalManage: "Set a writing goal",
    statsHeatmapGoalDayMet: "Daily goal met",
    statsHeatmapGoalDayMissed: "Daily goal not met",
    statsHeatmapGoalDayPending: "Daily goal not met yet",
    statsHeatmapGoalWeekMet: "Weekly goal met",
    statsHeatmapGoalWeekMissed: "Weekly goal not met",
    statsHeatmapGoalWeekPending: "Weekly goal not met yet",
    statsHeatmapGoalLegendDay: "Daily goal met",
    statsHeatmapGoalLegendWeek: "Weekly goal met",
  },
  fr: {
    diaryGoal: "Objectif d’écriture",
    diaryGoalNone: "Aucun objectif",
    diaryGoalTypeEntriesPerWeek: "Entrées par semaine",
    diaryGoalTypeWordsPerDay: "Mots par jour",
    diaryGoalTarget: "Cible de l’objectif",
    diaryGoalTargetRange: "Saisissez un nombre entier de {min} à {max} pour l’objectif d’écriture.",
    diaryGoalSummary: "Objectif : {goal}",
    diaryGoalEntriesPerWeek_one: "{count} entrée par semaine",
    diaryGoalEntriesPerWeek_other: "{count} entrées par semaine",
    diaryGoalWordsPerDay_one: "{count} mot par jour",
    diaryGoalWordsPerDay_other: "{count} mots par jour",
    statsGoalProgressWeek_one: "{progress} sur {count} entrée cette semaine",
    statsGoalProgressWeek_other: "{progress} sur {count} entrées cette semaine",
    statsGoalProgressDay_one: "{progress} sur {count} mot aujourd’hui",
    statsGoalProgressDay_other: "{progress} sur {count} mots aujourd’hui",
    statsGoalMetWeek: "Objectif atteint cette semaine",
    statsGoalMetDay: "Objectif atteint aujourd’hui",
    statsGoalStreakWeeks_one: "Série : {count} semaine",
    statsGoalStreakWeeks_other: "Série : {count} semaines",
    statsGoalStreakDays_one: "Série : {count} jour",
    statsGoalStreakDays_other: "Série : {count} jours",
    statsGoalBestWeeks_one: "Record : {count} semaine",
    statsGoalBestWeeks_other: "Record : {count} semaines",
    statsGoalBestDays_one: "Record : {count} jour",
    statsGoalBestDays_other: "Record : {count} jours",
    statsGoalNone: "Ce journal n’a pas encore d’objectif d’écriture.",
    statsGoalPerDiary: "Les objectifs d’écriture se fixent par journal, et aucun n’en a encore.",
    statsGoalPickDiary: "Les objectifs d’écriture se fixent par journal. Choisissez-en un pour voir son objectif sur la carte d’activité.",
    statsGoalManage: "Fixer un objectif d’écriture",
    statsHeatmapGoalDayMet: "Objectif du jour atteint",
    statsHeatmapGoalDayMissed: "Objectif du jour non atteint",
    statsHeatmapGoalDayPending: "Objectif du jour pas encore atteint",
    statsHeatmapGoalWeekMet: "Objectif de la semaine atteint",
    statsHeatmapGoalWeekMissed: "Objectif de la semaine non atteint",
    statsHeatmapGoalWeekPending: "Objectif de la semaine pas encore atteint",
    statsHeatmapGoalLegendDay: "Objectif atteint",
    statsHeatmapGoalLegendWeek: "Objectif atteint",
  },
  es: {
    diaryGoal: "Objetivo de escritura",
    diaryGoalNone: "Sin objetivo",
    diaryGoalTypeEntriesPerWeek: "Entradas por semana",
    diaryGoalTypeWordsPerDay: "Palabras por día",
    diaryGoalTarget: "Meta del objetivo",
    diaryGoalTargetRange: "Escribe un número entero de {min} a {max} para el objetivo de escritura.",
    diaryGoalSummary: "Objetivo: {goal}",
    diaryGoalEntriesPerWeek_one: "{count} entrada por semana",
    diaryGoalEntriesPerWeek_other: "{count} entradas por semana",
    diaryGoalWordsPerDay_one: "{count} palabra por día",
    diaryGoalWordsPerDay_other: "{count} palabras por día",
    statsGoalProgressWeek_one: "{progress} de {count} entrada esta semana",
    statsGoalProgressWeek_other: "{progress} de {count} entradas esta semana",
    statsGoalProgressDay_one: "{progress} de {count} palabra hoy",
    statsGoalProgressDay_other: "{progress} de {count} palabras hoy",
    statsGoalMetWeek: "Objetivo cumplido esta semana",
    statsGoalMetDay: "Objetivo cumplido hoy",
    statsGoalStreakWeeks_one: "Racha: {count} semana",
    statsGoalStreakWeeks_other: "Racha: {count} semanas",
    statsGoalStreakDays_one: "Racha: {count} día",
    statsGoalStreakDays_other: "Racha: {count} días",
    statsGoalBestWeeks_one: "Mejor: {count} semana",
    statsGoalBestWeeks_other: "Mejor: {count} semanas",
    statsGoalBestDays_one: "Mejor: {count} día",
    statsGoalBestDays_other: "Mejor: {count} días",
    statsGoalNone: "Este diario todavía no tiene un objetivo de escritura.",
    statsGoalPerDiary: "Los objetivos de escritura se fijan por diario, y ninguno tiene uno todavía.",
    statsGoalPickDiary:
      "Los objetivos de escritura se fijan por diario. Elige uno para ver su objetivo en el mapa de actividad.",
    statsGoalManage: "Fijar un objetivo de escritura",
    statsHeatmapGoalDayMet: "Objetivo diario cumplido",
    statsHeatmapGoalDayMissed: "Objetivo diario no cumplido",
    statsHeatmapGoalDayPending: "Objetivo diario aún no cumplido",
    statsHeatmapGoalWeekMet: "Objetivo semanal cumplido",
    statsHeatmapGoalWeekMissed: "Objetivo semanal no cumplido",
    statsHeatmapGoalWeekPending: "Objetivo semanal aún no cumplido",
    statsHeatmapGoalLegendDay: "Objetivo diario cumplido",
    statsHeatmapGoalLegendWeek: "Objetivo semanal cumplido",
  },
};
