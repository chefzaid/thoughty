import type { Language } from './translations';

/**
 * Life tracking's metric types and frequencies beyond ratings and numbers (ADR 0029, slice 3): their names in the
 * metric form, the words their cells read and show, and the daily, weekly and quarterly grids.
 */
export type LifeTypesTranslationKey =
  | 'lifeMetricTypeDuration'
  | 'lifeMetricTypeBoolean'
  | 'lifeMetricTypeChoice'
  | 'lifeMetricTypeFrequency'
  | 'lifeMetricTypeTrend'
  | 'lifeMetricTypeText'
  | 'lifeMetricTypeHelpBoolean'
  | 'lifeMetricTypeHelpFrequency'
  | 'lifeMetricTypeHelpTrend'
  | 'lifeMetricTypeHelpText'
  | 'lifeFrequencyDay'
  | 'lifeFrequencyWeek'
  | 'lifeFrequencyQuarter'
  | 'lifeMetricDurationUnit'
  | 'lifeUnitMinutes'
  | 'lifeUnitHours'
  | 'lifeUnitDays'
  | 'lifeUnitWeeks'
  | 'lifeUnitMonths'
  | 'lifeUnitYears'
  | 'lifeMetricOptions'
  | 'lifeMetricOptionFor'
  | 'lifeMetricOptionAdd'
  | 'lifeMetricOptionRemove'
  | 'lifeMetricOptionsInvalid'
  | 'lifeYes'
  | 'lifeNo'
  | 'lifeOftenNever'
  | 'lifeOftenRarely'
  | 'lifeOftenSometimes'
  | 'lifeOftenOften'
  | 'lifeOftenMany'
  | 'lifeTrendMuchWorse'
  | 'lifeTrendWorse'
  | 'lifeTrendSame'
  | 'lifeTrendBetter'
  | 'lifeTrendMuchBetter'
  | 'lifeValueYesNo'
  | 'lifeValueTrend'
  | 'lifeValueOption'
  | 'lifeValueTextTooLong'
  | 'lifeSummaryDuration'
  | 'lifeSummaryChoice'
  | 'lifeDailyMetrics'
  | 'lifeDay'
  | 'lifePreviousMonth'
  | 'lifeNextMonth'
  | 'lifeWeekShort'
  | 'lifeWeekFull'
  | 'lifeWeekCell'
  | 'lifeQuarterShort'
  | 'lifeQuarterFull';

export const lifeTypesTranslations: Record<Language, Record<LifeTypesTranslationKey, string>> = {
  en: {
    lifeMetricTypeDuration: 'Duration',
    lifeMetricTypeBoolean: 'Yes or no',
    lifeMetricTypeChoice: 'Choice',
    lifeMetricTypeFrequency: 'How often',
    lifeMetricTypeTrend: 'Trend',
    lifeMetricTypeText: 'Text',
    lifeMetricTypeHelpBoolean: 'Each period is recorded as Yes or No.',
    lifeMetricTypeHelpFrequency: 'Each period is recorded as Never, Rarely, Sometimes, Often or Many.',
    lifeMetricTypeHelpTrend: 'Each period is recorded as worse or better than before: -- much worse, - worse, = the same, + better, ++ much better.',
    lifeMetricTypeHelpText: 'Each period holds a few words, up to 500 characters.',
    lifeFrequencyDay: 'Daily',
    lifeFrequencyWeek: 'Weekly',
    lifeFrequencyQuarter: 'Quarterly',
    lifeMetricDurationUnit: 'Counted in',
    lifeUnitMinutes: 'Minutes',
    lifeUnitHours: 'Hours',
    lifeUnitDays: 'Days',
    lifeUnitWeeks: 'Weeks',
    lifeUnitMonths: 'Months',
    lifeUnitYears: 'Years',
    lifeMetricOptions: 'Options',
    lifeMetricOptionFor: 'Option {number}',
    lifeMetricOptionAdd: 'Add an option',
    lifeMetricOptionRemove: 'Remove option {number}',
    lifeMetricOptionsInvalid: 'Give 2 to 20 options, each with its own name.',
    lifeYes: 'Yes',
    lifeNo: 'No',
    lifeOftenNever: 'Never',
    lifeOftenRarely: 'Rarely',
    lifeOftenSometimes: 'Sometimes',
    lifeOftenOften: 'Often',
    lifeOftenMany: 'Many',
    lifeTrendMuchWorse: 'Much worse',
    lifeTrendWorse: 'Worse',
    lifeTrendSame: 'The same',
    lifeTrendBetter: 'Better',
    lifeTrendMuchBetter: 'Much better',
    lifeValueYesNo: 'Type {yes} or {no}, n/a when it does not apply, or leave it empty for no data.',
    lifeValueTrend: 'Type --, -, =, + or ++, or a word such as Better.',
    lifeValueOption: 'Type one of {options}, the start of it or its number.',
    lifeValueTextTooLong: 'Use at most {count} characters.',
    lifeSummaryDuration: 'Duration in {unit}',
    lifeSummaryChoice: 'Choice: {options}',
    lifeDailyMetrics: 'Daily metrics',
    lifeDay: 'Day',
    lifePreviousMonth: 'Previous month',
    lifeNextMonth: 'Next month',
    lifeWeekShort: 'W{week}',
    lifeWeekFull: 'Week {week}',
    lifeWeekCell: 'week {week} of {year}, from {date}',
    lifeQuarterShort: 'Q{quarter}',
    lifeQuarterFull: 'Quarter {quarter}',
  },
  fr: {
    lifeMetricTypeDuration: 'Durée',
    lifeMetricTypeBoolean: 'Oui ou non',
    lifeMetricTypeChoice: 'Choix',
    lifeMetricTypeFrequency: 'Fréquence',
    lifeMetricTypeTrend: 'Tendance',
    lifeMetricTypeText: 'Texte',
    lifeMetricTypeHelpBoolean: 'Chaque période se saisit Oui ou Non.',
    lifeMetricTypeHelpFrequency: 'Chaque période se saisit Jamais, Rarement, Parfois, Souvent ou Beaucoup.',
    lifeMetricTypeHelpTrend: 'Chaque période se saisit moins bien ou mieux qu’avant : -- bien moins bien, - moins bien, = pareil, + mieux, ++ bien mieux.',
    lifeMetricTypeHelpText: 'Chaque période contient quelques mots, jusqu’à 500 caractères.',
    lifeFrequencyDay: 'Quotidien',
    lifeFrequencyWeek: 'Hebdomadaire',
    lifeFrequencyQuarter: 'Trimestriel',
    lifeMetricDurationUnit: 'Compté en',
    lifeUnitMinutes: 'Minutes',
    lifeUnitHours: 'Heures',
    lifeUnitDays: 'Jours',
    lifeUnitWeeks: 'Semaines',
    lifeUnitMonths: 'Mois',
    lifeUnitYears: 'Années',
    lifeMetricOptions: 'Options',
    lifeMetricOptionFor: 'Option {number}',
    lifeMetricOptionAdd: 'Ajouter une option',
    lifeMetricOptionRemove: 'Retirer l’option {number}',
    lifeMetricOptionsInvalid: 'Donnez de 2 à 20 options, chacune avec son propre nom.',
    lifeYes: 'Oui',
    lifeNo: 'Non',
    lifeOftenNever: 'Jamais',
    lifeOftenRarely: 'Rarement',
    lifeOftenSometimes: 'Parfois',
    lifeOftenOften: 'Souvent',
    lifeOftenMany: 'Beaucoup',
    lifeTrendMuchWorse: 'Bien moins bien',
    lifeTrendWorse: 'Moins bien',
    lifeTrendSame: 'Pareil',
    lifeTrendBetter: 'Mieux',
    lifeTrendMuchBetter: 'Bien mieux',
    lifeValueYesNo: 'Tapez {yes} ou {no}, s.o. quand cela ne s’applique pas, ou laissez vide s’il n’y a pas de donnée.',
    lifeValueTrend: 'Tapez --, -, =, + ou ++, ou un mot comme Mieux.',
    lifeValueOption: 'Tapez l’une des options {options}, son début ou son numéro.',
    lifeValueTextTooLong: 'Utilisez au plus {count} caractères.',
    lifeSummaryDuration: 'Durée en {unit}',
    lifeSummaryChoice: 'Choix : {options}',
    lifeDailyMetrics: 'Indicateurs quotidiens',
    lifeDay: 'Jour',
    lifePreviousMonth: 'Mois précédent',
    lifeNextMonth: 'Mois suivant',
    lifeWeekShort: 'S{week}',
    lifeWeekFull: 'Semaine {week}',
    lifeWeekCell: 'semaine {week} de {year}, à partir du {date}',
    lifeQuarterShort: 'T{quarter}',
    lifeQuarterFull: 'Trimestre {quarter}',
  },
  es: {
    lifeMetricTypeDuration: 'Duración',
    lifeMetricTypeBoolean: 'Sí o no',
    lifeMetricTypeChoice: 'Opción',
    lifeMetricTypeFrequency: 'Frecuencia',
    lifeMetricTypeTrend: 'Tendencia',
    lifeMetricTypeText: 'Texto',
    lifeMetricTypeHelpBoolean: 'Cada periodo se registra como Sí o No.',
    lifeMetricTypeHelpFrequency: 'Cada periodo se registra como Nunca, Rara vez, A veces, A menudo o Mucho.',
    lifeMetricTypeHelpTrend: 'Cada periodo se registra como peor o mejor que antes: -- mucho peor, - peor, = igual, + mejor, ++ mucho mejor.',
    lifeMetricTypeHelpText: 'Cada periodo guarda unas palabras, hasta 500 caracteres.',
    lifeFrequencyDay: 'Diario',
    lifeFrequencyWeek: 'Semanal',
    lifeFrequencyQuarter: 'Trimestral',
    lifeMetricDurationUnit: 'Contado en',
    lifeUnitMinutes: 'Minutos',
    lifeUnitHours: 'Horas',
    lifeUnitDays: 'Días',
    lifeUnitWeeks: 'Semanas',
    lifeUnitMonths: 'Meses',
    lifeUnitYears: 'Años',
    lifeMetricOptions: 'Opciones',
    lifeMetricOptionFor: 'Opción {number}',
    lifeMetricOptionAdd: 'Añadir una opción',
    lifeMetricOptionRemove: 'Quitar la opción {number}',
    lifeMetricOptionsInvalid: 'Da de 2 a 20 opciones, cada una con su propio nombre.',
    lifeYes: 'Sí',
    lifeNo: 'No',
    lifeOftenNever: 'Nunca',
    lifeOftenRarely: 'Rara vez',
    lifeOftenSometimes: 'A veces',
    lifeOftenOften: 'A menudo',
    lifeOftenMany: 'Mucho',
    lifeTrendMuchWorse: 'Mucho peor',
    lifeTrendWorse: 'Peor',
    lifeTrendSame: 'Igual',
    lifeTrendBetter: 'Mejor',
    lifeTrendMuchBetter: 'Mucho mejor',
    lifeValueYesNo: 'Escribe {yes} o {no}, n/a cuando no aplique, o déjala vacía si no hay datos.',
    lifeValueTrend: 'Escribe --, -, =, + o ++, o una palabra como Mejor.',
    lifeValueOption: 'Escribe una de las opciones {options}, su comienzo o su número.',
    lifeValueTextTooLong: 'Usa como máximo {count} caracteres.',
    lifeSummaryDuration: 'Duración en {unit}',
    lifeSummaryChoice: 'Opción: {options}',
    lifeDailyMetrics: 'Indicadores diarios',
    lifeDay: 'Día',
    lifePreviousMonth: 'Mes anterior',
    lifeNextMonth: 'Mes siguiente',
    lifeWeekShort: 'S{week}',
    lifeWeekFull: 'Semana {week}',
    lifeWeekCell: 'semana {week} de {year}, desde el {date}',
    lifeQuarterShort: 'T{quarter}',
    lifeQuarterFull: 'Trimestre {quarter}',
  },
};
