import type { Language } from './translations';

/**
 * Life tracking's scores and charts (ADR 0029, slice 5): the grids' heatmap colours and their key, an area's averages,
 * one metric's scores, runs, shares and trend chart, and the area's metrics charted together.
 */
export type LifeScoresTranslationKey =
  | 'lifeHeatKeyRead'
  | 'lifeHeatWorse'
  | 'lifeHeatBetter'
  | 'lifeHeatLower'
  | 'lifeHeatHigher'
  | 'lifeHeatBar'
  | 'lifeWeekOf'
  | 'lifeShareYes'
  | 'lifeMostOften'
  | 'lifeRunDays_one'
  | 'lifeRunDays_other'
  | 'lifeRunWeeks_one'
  | 'lifeRunWeeks_other'
  | 'lifeRunMonths_one'
  | 'lifeRunMonths_other'
  | 'lifeRunQuarters_one'
  | 'lifeRunQuarters_other'
  | 'lifeRunYears_one'
  | 'lifeRunYears_other'
  | 'lifeChartTable'
  | 'lifeChartSeriesRead'
  | 'lifeChartMonthlyAverage'
  | 'lifeChartYearlyAverage'
  | 'lifeChartMetricTitle'
  | 'lifeChartAreaTitle'
  | 'lifeChartPeriod'
  | 'lifeScores'
  | 'lifeScoresEmpty'
  | 'lifeScoresHelp'
  | 'lifeScoresAverages'
  | 'lifeScoresAllTime'
  | 'lifeScoresLowest'
  | 'lifeScoresHighest'
  | 'lifeScoresOf'
  | 'lifeScoresTogether'
  | 'lifeScoresScale'
  | 'lifeScoresNoData'
  | 'lifeScoresAverage'
  | 'lifeScoresMostOften'
  | 'lifeScoresValues'
  | 'lifeScoresNotApplicable'
  | 'lifeScoresMissing'
  | 'lifeScoresByYear'
  | 'lifeScoresShares'
  | 'lifeScoresNoValues'
  | 'lifeScoresBestRun'
  | 'lifeScoresWorstRun'
  | 'lifeScoresRunsHelp'
  | 'lifeScoresRunsYesNo'
  | 'lifeScoresEarlier'
  | 'lifeScoresEarlierUndated';

export const lifeScoresTranslations: Record<Language, Record<LifeScoresTranslationKey, string>> = {
  en: {
    lifeHeatKeyRead: 'Each value on a scale is coloured: from orange for worse to blue for better when its metric says which way is better, from light to dark violet for lower to higher otherwise. A bar under the value grows with it.',
    lifeHeatWorse: 'Worse',
    lifeHeatBetter: 'Better',
    lifeHeatLower: 'Lower',
    lifeHeatHigher: 'Higher',
    lifeHeatBar: 'The bar under a value grows the better (or the higher) it is.',
    lifeWeekOf: 'week {week} of {year}',
    lifeShareYes: '{share} yes',
    lifeMostOften: '{option} ({share})',
    lifeRunDays_one: '{count} day, {first}',
    lifeRunDays_other: '{count} days in a row, {first} to {last}',
    lifeRunWeeks_one: '{count} week, {first}',
    lifeRunWeeks_other: '{count} weeks in a row, {first} to {last}',
    lifeRunMonths_one: '{count} month, {first}',
    lifeRunMonths_other: '{count} months in a row, {first} to {last}',
    lifeRunQuarters_one: '{count} quarter, {first}',
    lifeRunQuarters_other: '{count} quarters in a row, {first} to {last}',
    lifeRunYears_one: '{count} year, {first}',
    lifeRunYears_other: '{count} years in a row, {first} to {last}',
    lifeChartTable: 'Show as table',
    lifeChartSeriesRead: '{name}: from {from} to {to}, lowest {low}, highest {high}, latest {latest}.',
    lifeChartMonthlyAverage: 'Monthly average',
    lifeChartYearlyAverage: 'Yearly average',
    lifeChartMetricTitle: '{name} over time',
    lifeChartAreaTitle: 'Yearly averages: {scale}',
    lifeChartPeriod: 'Period',
    lifeScores: 'Scores and charts',
    lifeScoresEmpty: 'Add a metric to see its scores here. Texts have none.',
    lifeScoresHelp: 'Averages leave out periods with no data and periods that do not apply. Periods outside a metric’s dates are not missing. A metric continues the one it redefined when both are on the same scale.',
    lifeScoresAverages: 'Averages',
    lifeScoresAllTime: 'All time',
    lifeScoresLowest: 'Lowest',
    lifeScoresHighest: 'Highest',
    lifeScoresOf: 'Scores of',
    lifeScoresTogether: 'Metrics on the same scale',
    lifeScoresScale: 'Scale',
    lifeScoresNoData: 'No data',
    lifeScoresAverage: 'Average',
    lifeScoresMostOften: 'Most often',
    lifeScoresValues: 'Values',
    lifeScoresNotApplicable: 'Not applicable',
    lifeScoresMissing: 'Missing',
    lifeScoresByYear: '{name} by year',
    lifeScoresShares: 'Share of periods at each value: {name}',
    lifeScoresNoValues: 'No values yet.',
    lifeScoresBestRun: 'Best run',
    lifeScoresWorstRun: 'Worst run',
    lifeScoresRunsHelp: 'A run is periods in a row better, or worse, than the average.',
    lifeScoresRunsYesNo: 'A run is periods in a row with the better, or the worse, answer.',
    lifeScoresEarlier: 'Before, as {name} ({summary}) until {date}, on another scale: its scores stay apart.',
    lifeScoresEarlierUndated: 'Before, as {name} ({summary}), on another scale: its scores stay apart.',
  },
  fr: {
    lifeHeatKeyRead: 'Chaque valeur sur une échelle est colorée : de l’orange, pour moins bien, au bleu, pour mieux, quand son indicateur dit dans quel sens c’est mieux ; du violet clair au violet foncé, de plus bas à plus haut, sinon. Une barre sous la valeur grandit avec elle.',
    lifeHeatWorse: 'Moins bien',
    lifeHeatBetter: 'Mieux',
    lifeHeatLower: 'Plus bas',
    lifeHeatHigher: 'Plus haut',
    lifeHeatBar: 'La barre sous une valeur grandit à mesure qu’elle est meilleure (ou plus haute).',
    lifeWeekOf: 'semaine {week} de {year}',
    lifeShareYes: '{share} de oui',
    lifeMostOften: '{option} ({share})',
    lifeRunDays_one: '{count} jour, {first}',
    lifeRunDays_other: '{count} jours d’affilée, du {first} au {last}',
    lifeRunWeeks_one: '{count} semaine, {first}',
    lifeRunWeeks_other: '{count} semaines d’affilée, de la {first} à la {last}',
    lifeRunMonths_one: '{count} mois, {first}',
    lifeRunMonths_other: '{count} mois d’affilée, de {first} à {last}',
    lifeRunQuarters_one: '{count} trimestre, {first}',
    lifeRunQuarters_other: '{count} trimestres d’affilée, du {first} au {last}',
    lifeRunYears_one: '{count} an, {first}',
    lifeRunYears_other: '{count} ans d’affilée, de {first} à {last}',
    lifeChartTable: 'Afficher en tableau',
    lifeChartSeriesRead: '{name} : de {from} à {to}, au plus bas {low}, au plus haut {high}, en dernier {latest}.',
    lifeChartMonthlyAverage: 'Moyenne mensuelle',
    lifeChartYearlyAverage: 'Moyenne annuelle',
    lifeChartMetricTitle: '{name} au fil du temps',
    lifeChartAreaTitle: 'Moyennes annuelles : {scale}',
    lifeChartPeriod: 'Période',
    lifeScores: 'Scores et graphiques',
    lifeScoresEmpty: 'Ajoutez un indicateur pour voir ses scores ici. Les textes n’en ont pas.',
    lifeScoresHelp: 'Les moyennes laissent de côté les périodes sans donnée et celles qui ne s’appliquent pas. Les périodes en dehors des dates d’un indicateur ne manquent pas. Un indicateur prolonge celui qu’il redéfinit quand les deux sont sur la même échelle.',
    lifeScoresAverages: 'Moyennes',
    lifeScoresAllTime: 'Depuis le début',
    lifeScoresLowest: 'Plus bas',
    lifeScoresHighest: 'Plus haut',
    lifeScoresOf: 'Scores de',
    lifeScoresTogether: 'Indicateurs sur la même échelle',
    lifeScoresScale: 'Échelle',
    lifeScoresNoData: 'Aucune donnée',
    lifeScoresAverage: 'Moyenne',
    lifeScoresMostOften: 'Le plus souvent',
    lifeScoresValues: 'Valeurs',
    lifeScoresNotApplicable: 'Sans objet',
    lifeScoresMissing: 'Manquantes',
    lifeScoresByYear: '{name} par année',
    lifeScoresShares: 'Part des périodes pour chaque valeur : {name}',
    lifeScoresNoValues: 'Aucune valeur pour l’instant.',
    lifeScoresBestRun: 'Meilleure série',
    lifeScoresWorstRun: 'Pire série',
    lifeScoresRunsHelp: 'Une série, ce sont des périodes d’affilée meilleures, ou moins bonnes, que la moyenne.',
    lifeScoresRunsYesNo: 'Une série, ce sont des périodes d’affilée avec la meilleure, ou la moins bonne, réponse.',
    lifeScoresEarlier: 'Avant, comme {name} ({summary}) jusqu’au {date}, sur une autre échelle : ses scores restent à part.',
    lifeScoresEarlierUndated: 'Avant, comme {name} ({summary}), sur une autre échelle : ses scores restent à part.',
  },
  es: {
    lifeHeatKeyRead: 'Cada valor de una escala tiene color: del naranja, peor, al azul, mejor, cuando su indicador dice en qué sentido es mejor; del violeta claro al oscuro, de más bajo a más alto, si no. Una barra bajo el valor crece con él.',
    lifeHeatWorse: 'Peor',
    lifeHeatBetter: 'Mejor',
    lifeHeatLower: 'Más bajo',
    lifeHeatHigher: 'Más alto',
    lifeHeatBar: 'La barra bajo un valor crece cuanto mejor (o más alto) es.',
    lifeWeekOf: 'semana {week} de {year}',
    lifeShareYes: '{share} de sí',
    lifeMostOften: '{option} ({share})',
    lifeRunDays_one: '{count} día, {first}',
    lifeRunDays_other: '{count} días seguidos, del {first} al {last}',
    lifeRunWeeks_one: '{count} semana, {first}',
    lifeRunWeeks_other: '{count} semanas seguidas, de la {first} a la {last}',
    lifeRunMonths_one: '{count} mes, {first}',
    lifeRunMonths_other: '{count} meses seguidos, de {first} a {last}',
    lifeRunQuarters_one: '{count} trimestre, {first}',
    lifeRunQuarters_other: '{count} trimestres seguidos, del {first} al {last}',
    lifeRunYears_one: '{count} año, {first}',
    lifeRunYears_other: '{count} años seguidos, de {first} a {last}',
    lifeChartTable: 'Mostrar como tabla',
    lifeChartSeriesRead: '{name}: de {from} a {to}, mínimo {low}, máximo {high}, último {latest}.',
    lifeChartMonthlyAverage: 'Media mensual',
    lifeChartYearlyAverage: 'Media anual',
    lifeChartMetricTitle: '{name} a lo largo del tiempo',
    lifeChartAreaTitle: 'Medias anuales: {scale}',
    lifeChartPeriod: 'Periodo',
    lifeScores: 'Puntuaciones y gráficos',
    lifeScoresEmpty: 'Añade un indicador para ver aquí sus puntuaciones. Los textos no tienen.',
    lifeScoresHelp: 'Las medias dejan fuera los periodos sin datos y los que no aplican. Los periodos fuera de las fechas de un indicador no faltan. Un indicador continúa el que redefine cuando ambos están en la misma escala.',
    lifeScoresAverages: 'Medias',
    lifeScoresAllTime: 'Desde el principio',
    lifeScoresLowest: 'Mínimo',
    lifeScoresHighest: 'Máximo',
    lifeScoresOf: 'Puntuaciones de',
    lifeScoresTogether: 'Indicadores en la misma escala',
    lifeScoresScale: 'Escala',
    lifeScoresNoData: 'Sin datos',
    lifeScoresAverage: 'Media',
    lifeScoresMostOften: 'Lo más frecuente',
    lifeScoresValues: 'Valores',
    lifeScoresNotApplicable: 'No aplica',
    lifeScoresMissing: 'Faltan',
    lifeScoresByYear: '{name} por año',
    lifeScoresShares: 'Proporción de periodos en cada valor: {name}',
    lifeScoresNoValues: 'Aún no hay valores.',
    lifeScoresBestRun: 'Mejor racha',
    lifeScoresWorstRun: 'Peor racha',
    lifeScoresRunsHelp: 'Una racha son periodos seguidos mejores, o peores, que la media.',
    lifeScoresRunsYesNo: 'Una racha son periodos seguidos con la mejor, o la peor, respuesta.',
    lifeScoresEarlier: 'Antes, como {name} ({summary}) hasta el {date}, en otra escala: sus puntuaciones van aparte.',
    lifeScoresEarlierUndated: 'Antes, como {name} ({summary}), en otra escala: sus puntuaciones van aparte.',
  },
};
