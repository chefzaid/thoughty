import type { Language } from './translations';

/**
 * Life tracking slice 12: goals on metrics and logs, their progress and gentle notes on the pace, and the goals beside Stats' writing goal.
 */
export type LifeGoalsTranslationKey =
  | 'lifeGoalsTitle'
  | 'lifeGoalsIntro'
  | 'lifeGoalsOpen'
  | 'lifeGoalsSection'
  | 'lifeGoalsEmpty'
  | 'lifeGoalAdd'
  | 'lifeGoalEditTitle'
  | 'lifeGoalSubject'
  | 'lifeGoalSubjectChoose'
  | 'lifeGoalSubjectMetrics'
  | 'lifeGoalSubjectLogs'
  | 'lifeGoalMeasure'
  | 'lifeGoalMeasure_average'
  | 'lifeGoalMeasure_total'
  | 'lifeGoalMeasure_countMetric'
  | 'lifeGoalMeasure_countBoolean'
  | 'lifeGoalMeasure_countLog'
  | 'lifeGoalMeasure_averageField'
  | 'lifeGoalMeasure_totalField'
  | 'lifeGoalField'
  | 'lifeGoalComparison'
  | 'lifeGoalComparison_at_least'
  | 'lifeGoalComparison_at_most'
  | 'lifeGoalComparisonWord_at_least'
  | 'lifeGoalComparisonWord_at_most'
  | 'lifeGoalTarget'
  | 'lifeGoalSpan'
  | 'lifeGoalSpan_week'
  | 'lifeGoalSpan_month'
  | 'lifeGoalSpan_quarter'
  | 'lifeGoalSpan_year'
  | 'lifeGoalSpan_dates'
  | 'lifeGoalSpanNow_week'
  | 'lifeGoalSpanNow_month'
  | 'lifeGoalSpanNow_quarter'
  | 'lifeGoalSpanNow_year'
  | 'lifeGoalSpanNow_dates'
  | 'lifeGoalStartsOn'
  | 'lifeGoalEndsOn'
  | 'lifeGoalName'
  | 'lifeGoalNeedsTarget'
  | 'lifeGoalTargetRequired'
  | 'lifeGoalSubjectRequired'
  | 'lifeGoalFieldRequired'
  | 'lifeGoalDatesRequired'
  | 'lifeGoalNoField'
  | 'lifeGoalSentence'
  | 'lifeGoalProgress'
  | 'lifeGoalAverageSoFar'
  | 'lifeGoalState_reached'
  | 'lifeGoalState_kept'
  | 'lifeGoalState_onTrack'
  | 'lifeGoalState_behind'
  | 'lifeGoalState_over'
  | 'lifeGoalState_ended'
  | 'lifeGoalState_noData'
  | 'lifeGoalBehindTotal'
  | 'lifeGoalBehindAverage'
  | 'lifeGoalAboveAverage'
  | 'lifeGoalBehindLimit'
  | 'lifeGoalOverNext'
  | 'lifeGoalEndedOn'
  | 'lifeGoalEditNamed'
  | 'lifeGoalDeleteNamed'
  | 'lifeGoalDeleteTitle'
  | 'lifeGoalDeleteMessage'
  | 'lifeGoalAdded'
  | 'lifeGoalSaved'
  | 'lifeGoalDeleted'
  | 'lifeGoalLimit'
  | 'lifeGoalsStatsTitle'
  | 'lifeGoalsStatsEmpty'
  | 'lifeGoalsStatsOpen';

export const lifeGoalsTranslations: Record<Language, Record<LifeGoalsTranslationKey, string>> = {
  en: {
    lifeGoalsTitle: 'Goals and habits',
    lifeGoalsIntro: 'Aim for something in any area, check off your habits and compare your typical week with what happened.',
    lifeGoalsOpen: 'Goals and habits',
    lifeGoalsSection: 'Goals',
    lifeGoalsEmpty: 'No goal yet. Set one on a metric or a log: an average Happiness of 4 this year, 20 books, 150 lifting days.',
    lifeGoalAdd: 'Set a goal',
    lifeGoalEditTitle: 'Change the goal',
    lifeGoalSubject: 'What it measures',
    lifeGoalSubjectChoose: 'Choose a metric or a log',
    lifeGoalSubjectMetrics: 'Metrics',
    lifeGoalSubjectLogs: 'Logs',
    lifeGoalMeasure: 'Measure',
    lifeGoalMeasure_average: 'Average',
    lifeGoalMeasure_total: 'Total',
    lifeGoalMeasure_countMetric: 'Periods meeting its target',
    lifeGoalMeasure_countBoolean: 'Periods with yes',
    lifeGoalMeasure_countLog: 'Items done',
    lifeGoalMeasure_averageField: 'Average of {field}',
    lifeGoalMeasure_totalField: 'Total of {field}',
    lifeGoalField: 'Field',
    lifeGoalComparison: 'Aim',
    lifeGoalComparison_at_least: 'At least',
    lifeGoalComparison_at_most: 'At most',
    lifeGoalComparisonWord_at_least: 'at least',
    lifeGoalComparisonWord_at_most: 'at most',
    lifeGoalTarget: 'Target',
    lifeGoalSpan: 'Over',
    lifeGoalSpan_week: 'Each week',
    lifeGoalSpan_month: 'Each month',
    lifeGoalSpan_quarter: 'Each quarter',
    lifeGoalSpan_year: 'Each year',
    lifeGoalSpan_dates: 'Between two days',
    lifeGoalSpanNow_week: 'this week',
    lifeGoalSpanNow_month: 'this month',
    lifeGoalSpanNow_quarter: 'this quarter',
    lifeGoalSpanNow_year: 'this year',
    lifeGoalSpanNow_dates: 'from {first} to {last}',
    lifeGoalStartsOn: 'From',
    lifeGoalEndsOn: 'To',
    lifeGoalName: 'Your words for it (optional)',
    lifeGoalNeedsTarget: 'Give this metric a target in its settings to count the periods that meet it.',
    lifeGoalTargetRequired: 'Type the target as a number.',
    lifeGoalSubjectRequired: 'Choose a metric or a log.',
    lifeGoalFieldRequired: 'Choose a number, amount or rating field of the log.',
    lifeGoalDatesRequired: 'Give the first and last days, the last on or after the first.',
    lifeGoalNoField: 'This log has no number, amount or rating field: it can count its items done.',
    lifeGoalSentence: '{measure}: {comparison} {target}, {span}',
    lifeGoalProgress: '{current} of {target}',
    lifeGoalAverageSoFar: 'Average so far: {current}',
    lifeGoalState_reached: 'Reached',
    lifeGoalState_kept: 'Kept within it',
    lifeGoalState_onTrack: 'On track',
    lifeGoalState_behind: 'Behind the pace for now',
    lifeGoalState_over: 'Past the limit',
    lifeGoalState_ended: 'Ended',
    lifeGoalState_noData: 'No values yet',
    lifeGoalBehindTotal: 'About {expected} by now would keep it on track: there is time to catch up.',
    lifeGoalBehindAverage: 'Below the target so far, with time to come back to it.',
    lifeGoalAboveAverage: 'Above the limit so far, with time to come back under it.',
    lifeGoalBehindLimit: 'A little above the pace for this limit so far.',
    lifeGoalOverNext: 'A fresh start comes on {date}.',
    lifeGoalEndedOn: 'Ended on {date} at {current}.',
    lifeGoalEditNamed: 'Change {name}',
    lifeGoalDeleteNamed: 'Let {name} go',
    lifeGoalDeleteTitle: 'Let this goal go?',
    lifeGoalDeleteMessage: 'What it measures stays as it is.',
    lifeGoalAdded: 'Goal set.',
    lifeGoalSaved: 'Goal changed.',
    lifeGoalDeleted: 'Goal let go.',
    lifeGoalLimit: 'You have {limit} goals, the most you can set.',
    lifeGoalsStatsTitle: 'Life goals',
    lifeGoalsStatsEmpty: 'Set goals on your metrics and logs in Life tracking.',
    lifeGoalsStatsOpen: 'Open goals and habits',
  },
  fr: {
    lifeGoalsTitle: 'Objectifs et habitudes',
    lifeGoalsIntro: 'Visez quelque chose dans n’importe quel domaine, cochez vos habitudes et comparez votre semaine type avec ce qui s’est passé.',
    lifeGoalsOpen: 'Objectifs et habitudes',
    lifeGoalsSection: 'Objectifs',
    lifeGoalsEmpty: 'Aucun objectif pour l’instant. Fixez-en un sur un indicateur ou un carnet : un bonheur moyen de 4 cette année, 20 livres, 150 jours de musculation.',
    lifeGoalAdd: 'Fixer un objectif',
    lifeGoalEditTitle: 'Modifier l’objectif',
    lifeGoalSubject: 'Ce qu’il mesure',
    lifeGoalSubjectChoose: 'Choisissez un indicateur ou un carnet',
    lifeGoalSubjectMetrics: 'Indicateurs',
    lifeGoalSubjectLogs: 'Carnets',
    lifeGoalMeasure: 'Mesure',
    lifeGoalMeasure_average: 'Moyenne',
    lifeGoalMeasure_total: 'Total',
    lifeGoalMeasure_countMetric: 'Périodes atteignant sa cible',
    lifeGoalMeasure_countBoolean: 'Périodes avec oui',
    lifeGoalMeasure_countLog: 'Éléments faits',
    lifeGoalMeasure_averageField: 'Moyenne de {field}',
    lifeGoalMeasure_totalField: 'Total de {field}',
    lifeGoalField: 'Champ',
    lifeGoalComparison: 'But',
    lifeGoalComparison_at_least: 'Au moins',
    lifeGoalComparison_at_most: 'Au plus',
    lifeGoalComparisonWord_at_least: 'au moins',
    lifeGoalComparisonWord_at_most: 'au plus',
    lifeGoalTarget: 'Cible',
    lifeGoalSpan: 'Sur',
    lifeGoalSpan_week: 'Chaque semaine',
    lifeGoalSpan_month: 'Chaque mois',
    lifeGoalSpan_quarter: 'Chaque trimestre',
    lifeGoalSpan_year: 'Chaque année',
    lifeGoalSpan_dates: 'Entre deux jours',
    lifeGoalSpanNow_week: 'cette semaine',
    lifeGoalSpanNow_month: 'ce mois-ci',
    lifeGoalSpanNow_quarter: 'ce trimestre',
    lifeGoalSpanNow_year: 'cette année',
    lifeGoalSpanNow_dates: 'du {first} au {last}',
    lifeGoalStartsOn: 'Du',
    lifeGoalEndsOn: 'Au',
    lifeGoalName: 'Vos mots pour le dire (facultatif)',
    lifeGoalNeedsTarget: 'Donnez une cible à cet indicateur dans ses réglages pour compter les périodes qui l’atteignent.',
    lifeGoalTargetRequired: 'Saisissez la cible sous forme de nombre.',
    lifeGoalSubjectRequired: 'Choisissez un indicateur ou un carnet.',
    lifeGoalFieldRequired: 'Choisissez un champ nombre, montant ou note du carnet.',
    lifeGoalDatesRequired: 'Indiquez le premier et le dernier jour, le dernier au plus tôt le premier.',
    lifeGoalNoField: 'Ce carnet n’a pas de champ nombre, montant ou note : il peut compter ses éléments faits.',
    lifeGoalSentence: '{measure} : {comparison} {target}, {span}',
    lifeGoalProgress: '{current} sur {target}',
    lifeGoalAverageSoFar: 'Moyenne jusqu’ici : {current}',
    lifeGoalState_reached: 'Atteint',
    lifeGoalState_kept: 'Tenu',
    lifeGoalState_onTrack: 'En bonne voie',
    lifeGoalState_behind: 'En retard sur le rythme pour l’instant',
    lifeGoalState_over: 'Au-delà de la limite',
    lifeGoalState_ended: 'Terminé',
    lifeGoalState_noData: 'Pas encore de valeurs',
    lifeGoalBehindTotal: 'Environ {expected} à ce stade le garderait en bonne voie : il reste du temps pour rattraper.',
    lifeGoalBehindAverage: 'En dessous de la cible jusqu’ici, avec le temps d’y revenir.',
    lifeGoalAboveAverage: 'Au-dessus de la limite jusqu’ici, avec le temps de repasser en dessous.',
    lifeGoalBehindLimit: 'Un peu au-dessus du rythme de cette limite jusqu’ici.',
    lifeGoalOverNext: 'Un nouveau départ arrive le {date}.',
    lifeGoalEndedOn: 'Terminé le {date} à {current}.',
    lifeGoalEditNamed: 'Modifier {name}',
    lifeGoalDeleteNamed: 'Retirer {name}',
    lifeGoalDeleteTitle: 'Retirer cet objectif ?',
    lifeGoalDeleteMessage: 'Ce qu’il mesure reste tel quel.',
    lifeGoalAdded: 'Objectif fixé.',
    lifeGoalSaved: 'Objectif modifié.',
    lifeGoalDeleted: 'Objectif retiré.',
    lifeGoalLimit: 'Vous avez {limit} objectifs, le maximum possible.',
    lifeGoalsStatsTitle: 'Objectifs de vie',
    lifeGoalsStatsEmpty: 'Fixez des objectifs sur vos indicateurs et carnets dans le Suivi de vie.',
    lifeGoalsStatsOpen: 'Ouvrir les objectifs et habitudes',
  },
  es: {
    lifeGoalsTitle: 'Objetivos y hábitos',
    lifeGoalsIntro: 'Apunta a algo en cualquier ámbito, marca tus hábitos y compara tu semana tipo con lo que pasó.',
    lifeGoalsOpen: 'Objetivos y hábitos',
    lifeGoalsSection: 'Objetivos',
    lifeGoalsEmpty: 'Aún no hay objetivos. Fija uno en un indicador o un registro: una felicidad media de 4 este año, 20 libros, 150 días de pesas.',
    lifeGoalAdd: 'Fijar un objetivo',
    lifeGoalEditTitle: 'Cambiar el objetivo',
    lifeGoalSubject: 'Qué mide',
    lifeGoalSubjectChoose: 'Elige un indicador o un registro',
    lifeGoalSubjectMetrics: 'Indicadores',
    lifeGoalSubjectLogs: 'Registros',
    lifeGoalMeasure: 'Medida',
    lifeGoalMeasure_average: 'Media',
    lifeGoalMeasure_total: 'Total',
    lifeGoalMeasure_countMetric: 'Periodos que alcanzan su meta',
    lifeGoalMeasure_countBoolean: 'Periodos con sí',
    lifeGoalMeasure_countLog: 'Elementos hechos',
    lifeGoalMeasure_averageField: 'Media de {field}',
    lifeGoalMeasure_totalField: 'Total de {field}',
    lifeGoalField: 'Campo',
    lifeGoalComparison: 'Propósito',
    lifeGoalComparison_at_least: 'Al menos',
    lifeGoalComparison_at_most: 'Como máximo',
    lifeGoalComparisonWord_at_least: 'al menos',
    lifeGoalComparisonWord_at_most: 'como máximo',
    lifeGoalTarget: 'Meta',
    lifeGoalSpan: 'Durante',
    lifeGoalSpan_week: 'Cada semana',
    lifeGoalSpan_month: 'Cada mes',
    lifeGoalSpan_quarter: 'Cada trimestre',
    lifeGoalSpan_year: 'Cada año',
    lifeGoalSpan_dates: 'Entre dos días',
    lifeGoalSpanNow_week: 'esta semana',
    lifeGoalSpanNow_month: 'este mes',
    lifeGoalSpanNow_quarter: 'este trimestre',
    lifeGoalSpanNow_year: 'este año',
    lifeGoalSpanNow_dates: 'del {first} al {last}',
    lifeGoalStartsOn: 'Del',
    lifeGoalEndsOn: 'Al',
    lifeGoalName: 'Tus palabras para nombrarlo (opcional)',
    lifeGoalNeedsTarget: 'Da una meta a este indicador en sus ajustes para contar los periodos que la alcanzan.',
    lifeGoalTargetRequired: 'Escribe la meta como un número.',
    lifeGoalSubjectRequired: 'Elige un indicador o un registro.',
    lifeGoalFieldRequired: 'Elige un campo de número, importe o puntuación del registro.',
    lifeGoalDatesRequired: 'Indica el primer y el último día, el último igual o posterior al primero.',
    lifeGoalNoField: 'Este registro no tiene campo de número, importe o puntuación: puede contar sus elementos hechos.',
    lifeGoalSentence: '{measure}: {comparison} {target}, {span}',
    lifeGoalProgress: '{current} de {target}',
    lifeGoalAverageSoFar: 'Media hasta ahora: {current}',
    lifeGoalState_reached: 'Alcanzado',
    lifeGoalState_kept: 'Cumplido',
    lifeGoalState_onTrack: 'Bien encaminado',
    lifeGoalState_behind: 'Por detrás del ritmo por ahora',
    lifeGoalState_over: 'Por encima del límite',
    lifeGoalState_ended: 'Terminado',
    lifeGoalState_noData: 'Aún sin valores',
    lifeGoalBehindTotal: 'Unos {expected} a estas alturas lo mantendrían bien encaminado: hay tiempo para ponerse al día.',
    lifeGoalBehindAverage: 'Por debajo de la meta hasta ahora, con tiempo para volver a ella.',
    lifeGoalAboveAverage: 'Por encima del límite hasta ahora, con tiempo para volver por debajo.',
    lifeGoalBehindLimit: 'Un poco por encima del ritmo de este límite hasta ahora.',
    lifeGoalOverNext: 'Un nuevo comienzo llega el {date}.',
    lifeGoalEndedOn: 'Terminó el {date} en {current}.',
    lifeGoalEditNamed: 'Cambiar {name}',
    lifeGoalDeleteNamed: 'Dejar {name}',
    lifeGoalDeleteTitle: '¿Dejar este objetivo?',
    lifeGoalDeleteMessage: 'Lo que mide se queda como está.',
    lifeGoalAdded: 'Objetivo fijado.',
    lifeGoalSaved: 'Objetivo cambiado.',
    lifeGoalDeleted: 'Objetivo dejado.',
    lifeGoalLimit: 'Tienes {limit} objetivos, el máximo posible.',
    lifeGoalsStatsTitle: 'Objetivos de vida',
    lifeGoalsStatsEmpty: 'Fija objetivos en tus indicadores y registros en el Seguimiento vital.',
    lifeGoalsStatsOpen: 'Abrir objetivos y hábitos',
  },
};
