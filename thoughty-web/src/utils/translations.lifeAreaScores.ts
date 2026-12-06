import type { Language } from './translations';

/**
 * Life tracking slice 13: area scores and the life score, their weights, the wheel of life, and the remaining
 * statistics of a metric (median, standard deviation, quarters, a moving average and personal records).
 */
export type LifeAreaScoresTranslationKey =
  | 'lifeAreaScoresTitle'
  | 'lifeAreaScoresIntro'
  | 'lifeAreaScoresOpen'
  | 'lifeAreaScoresEmpty'
  | 'lifeAreaScoresHelp'
  | 'lifeScoresLifeAndAreas'
  | 'lifeScoresLife'
  | 'lifeScoresArea'
  | 'lifeScoresSpan'
  | 'lifeScoresSpans_month'
  | 'lifeScoresSpans_quarter'
  | 'lifeScoresSpans_year'
  | 'lifeScoresSpan_month'
  | 'lifeScoresSpan_quarter'
  | 'lifeScoresSpan_year'
  | 'lifeScoresBy_month'
  | 'lifeScoresBy_quarter'
  | 'lifeScoresBy_year'
  | 'lifeScoresNoneYet'
  | 'lifeScoreOutOf'
  | 'lifeWheelTitle'
  | 'lifeWheelHelp'
  | 'lifeWheelPeriod'
  | 'lifeWheelCompare'
  | 'lifeWheelCompareNone'
  | 'lifeWheelChange'
  | 'lifeWheelFewAreas'
  | 'lifeScoreWeightArea'
  | 'lifeScoreWeightMetric'
  | 'lifeScoreWeightNone'
  | 'lifeScoreWeightUsual'
  | 'lifeScoreWeightTimes'
  | 'lifeScoreWeightAreaHelp'
  | 'lifeScoreWeightMetricHelp'
  | 'lifeScoresMedian'
  | 'lifeScoresDeviation'
  | 'lifeScoresQuarter'
  | 'lifeScoresByQuarter'
  | 'lifeChartMoving'
  | 'lifeChartMovingNone'
  | 'lifeChartMovingOver'
  | 'lifeChartMovingAverage'
  | 'lifeRecordLatest'
  | 'lifeRecordBest_month'
  | 'lifeRecordBest_quarter'
  | 'lifeRecordBest_year'
  | 'lifeRecordRank_month'
  | 'lifeRecordRank_quarter'
  | 'lifeRecordRank_year'
  | 'lifeOrdinal_one'
  | 'lifeOrdinal_two'
  | 'lifeOrdinal_few'
  | 'lifeOrdinal_other'
  | 'lifeRecordsStatsTitle'
  | 'lifeRecordsStatsHelp'
  | 'lifeRecordsStatsEmpty';

export const lifeAreaScoresTranslations: Record<Language, Record<LifeAreaScoresTranslationKey, string>> = {
  en: {
    lifeAreaScoresTitle: 'Area scores',
    lifeAreaScoresIntro: 'How each area of your life went, and your life as a whole, month by month, quarter by quarter and year by year.',
    lifeAreaScoresOpen: 'Area scores',
    lifeAreaScoresEmpty: 'No area has a score yet. Scores come from metrics on a scale where one way is better: ratings, yes or no, how often, trends, or numbers with a lowest and a highest value.',
    lifeAreaScoresHelp: 'Each value is placed on its metric’s scale, from 0 at its worst end to 10 at its best. An area’s score is the average of its metrics’ scores, each counting as much as its weight, and the life score the average of the areas’ scores, weighed the same way. Choose the weights in an area’s or a metric’s form.',
    lifeScoresLifeAndAreas: 'Life score and area scores',
    lifeScoresLife: 'Life score',
    lifeScoresArea: 'Area',
    lifeScoresSpan: 'Periods',
    lifeScoresSpans_month: 'Months',
    lifeScoresSpans_quarter: 'Quarters',
    lifeScoresSpans_year: 'Years',
    lifeScoresSpan_month: 'Month',
    lifeScoresSpan_quarter: 'Quarter',
    lifeScoresSpan_year: 'Year',
    lifeScoresBy_month: 'Scores month by month',
    lifeScoresBy_quarter: 'Scores quarter by quarter',
    lifeScoresBy_year: 'Scores year by year',
    lifeScoresNoneYet: 'No score in these periods yet.',
    lifeScoreOutOf: '{score} out of 10',
    lifeWheelTitle: 'Wheel of life',
    lifeWheelHelp: 'Each spoke is an area, from 0 at the centre to 10 at the rim. Compare any period with another, such as this year with last year.',
    lifeWheelPeriod: 'Period',
    lifeWheelCompare: 'Compare with',
    lifeWheelCompareNone: 'Nothing',
    lifeWheelChange: 'Change',
    lifeWheelFewAreas: 'The wheel needs three areas with a score. Here are the scores as a table.',
    lifeScoreWeightArea: 'Weight in the life score',
    lifeScoreWeightMetric: 'Weight in the area’s score',
    lifeScoreWeightNone: 'Left out',
    lifeScoreWeightUsual: '{weight} (as much as the others)',
    lifeScoreWeightTimes: '{weight} times as much',
    lifeScoreWeightAreaHelp: 'How much this area counts in your life score.',
    lifeScoreWeightMetricHelp: 'How much this metric counts in its area’s score.',
    lifeScoresMedian: 'Median',
    lifeScoresDeviation: 'Standard deviation',
    lifeScoresQuarter: 'Quarter',
    lifeScoresByQuarter: '{name} by quarter',
    lifeChartMoving: 'Moving average',
    lifeChartMovingNone: 'None',
    lifeChartMovingOver: 'Over {count} periods',
    lifeChartMovingAverage: 'Moving average ({count} periods)',
    lifeRecordLatest: 'Latest record',
    lifeRecordBest_month: '{period}: your best month of {count}',
    lifeRecordBest_quarter: '{period}: your best quarter of {count}',
    lifeRecordBest_year: '{period}: your best year of {count}',
    lifeRecordRank_month: '{period}: your {rank} best month of {count}',
    lifeRecordRank_quarter: '{period}: your {rank} best quarter of {count}',
    lifeRecordRank_year: '{period}: your {rank} best year of {count}',
    lifeOrdinal_one: '{rank}st',
    lifeOrdinal_two: '{rank}nd',
    lifeOrdinal_few: '{rank}rd',
    lifeOrdinal_other: '{rank}th',
    lifeRecordsStatsTitle: 'Life records',
    lifeRecordsStatsHelp: 'Metrics whose latest period was among their three best.',
    lifeRecordsStatsEmpty: 'No metric’s latest period is among its three best yet.',
  },
  fr: {
    lifeAreaScoresTitle: 'Scores des domaines',
    lifeAreaScoresIntro: 'Comment s’est passé chaque domaine de votre vie, et votre vie dans son ensemble, mois par mois, trimestre par trimestre et année par année.',
    lifeAreaScoresOpen: 'Scores des domaines',
    lifeAreaScoresEmpty: 'Aucun domaine n’a encore de score. Les scores viennent des indicateurs sur une échelle où un sens est meilleur : notes, oui ou non, fréquences, tendances, ou nombres avec une valeur minimale et maximale.',
    lifeAreaScoresHelp: 'Chaque valeur est placée sur l’échelle de son indicateur, de 0 à son pire bout à 10 à son meilleur. Le score d’un domaine est la moyenne des scores de ses indicateurs, chacun comptant autant que son poids, et le score de vie la moyenne des scores des domaines, pondérés de la même façon. Choisissez les poids dans le formulaire d’un domaine ou d’un indicateur.',
    lifeScoresLifeAndAreas: 'Score de vie et scores des domaines',
    lifeScoresLife: 'Score de vie',
    lifeScoresArea: 'Domaine',
    lifeScoresSpan: 'Périodes',
    lifeScoresSpans_month: 'Mois',
    lifeScoresSpans_quarter: 'Trimestres',
    lifeScoresSpans_year: 'Années',
    lifeScoresSpan_month: 'Mois',
    lifeScoresSpan_quarter: 'Trimestre',
    lifeScoresSpan_year: 'Année',
    lifeScoresBy_month: 'Scores mois par mois',
    lifeScoresBy_quarter: 'Scores trimestre par trimestre',
    lifeScoresBy_year: 'Scores année par année',
    lifeScoresNoneYet: 'Pas encore de score sur ces périodes.',
    lifeScoreOutOf: '{score} sur 10',
    lifeWheelTitle: 'Roue de la vie',
    lifeWheelHelp: 'Chaque rayon est un domaine, de 0 au centre à 10 sur le bord. Comparez n’importe quelle période avec une autre, comme cette année avec l’an dernier.',
    lifeWheelPeriod: 'Période',
    lifeWheelCompare: 'Comparer avec',
    lifeWheelCompareNone: 'Rien',
    lifeWheelChange: 'Écart',
    lifeWheelFewAreas: 'La roue a besoin de trois domaines avec un score. Voici les scores sous forme de tableau.',
    lifeScoreWeightArea: 'Poids dans le score de vie',
    lifeScoreWeightMetric: 'Poids dans le score du domaine',
    lifeScoreWeightNone: 'Non compté',
    lifeScoreWeightUsual: '{weight} (autant que les autres)',
    lifeScoreWeightTimes: '{weight} fois plus',
    lifeScoreWeightAreaHelp: 'Combien ce domaine compte dans votre score de vie.',
    lifeScoreWeightMetricHelp: 'Combien cet indicateur compte dans le score de son domaine.',
    lifeScoresMedian: 'Médiane',
    lifeScoresDeviation: 'Écart type',
    lifeScoresQuarter: 'Trimestre',
    lifeScoresByQuarter: '{name} par trimestre',
    lifeChartMoving: 'Moyenne mobile',
    lifeChartMovingNone: 'Aucune',
    lifeChartMovingOver: 'Sur {count} périodes',
    lifeChartMovingAverage: 'Moyenne mobile ({count} périodes)',
    lifeRecordLatest: 'Dernier record',
    lifeRecordBest_month: '{period} : votre meilleur mois sur {count}',
    lifeRecordBest_quarter: '{period} : votre meilleur trimestre sur {count}',
    lifeRecordBest_year: '{period} : votre meilleure année sur {count}',
    lifeRecordRank_month: '{period} : votre {rank} meilleur mois sur {count}',
    lifeRecordRank_quarter: '{period} : votre {rank} meilleur trimestre sur {count}',
    lifeRecordRank_year: '{period} : votre {rank} meilleure année sur {count}',
    lifeOrdinal_one: '{rank}er',
    lifeOrdinal_two: '{rank}e',
    lifeOrdinal_few: '{rank}e',
    lifeOrdinal_other: '{rank}e',
    lifeRecordsStatsTitle: 'Records de vie',
    lifeRecordsStatsHelp: 'Les indicateurs dont la dernière période compte parmi leurs trois meilleures.',
    lifeRecordsStatsEmpty: 'La dernière période d’aucun indicateur ne compte encore parmi ses trois meilleures.',
  },
  es: {
    lifeAreaScoresTitle: 'Puntuaciones de los ámbitos',
    lifeAreaScoresIntro: 'Cómo fue cada ámbito de tu vida, y tu vida en conjunto, mes a mes, trimestre a trimestre y año a año.',
    lifeAreaScoresOpen: 'Puntuaciones de los ámbitos',
    lifeAreaScoresEmpty: 'Ningún ámbito tiene puntuación todavía. Las puntuaciones vienen de los indicadores en una escala donde un sentido es mejor: valoraciones, sí o no, frecuencias, tendencias o números con un valor mínimo y uno máximo.',
    lifeAreaScoresHelp: 'Cada valor se sitúa en la escala de su indicador, de 0 en su peor extremo a 10 en el mejor. La puntuación de un ámbito es la media de las puntuaciones de sus indicadores, cada uno contando tanto como su peso, y la puntuación vital la media de las de los ámbitos, ponderadas igual. Elige los pesos en el formulario de un ámbito o de un indicador.',
    lifeScoresLifeAndAreas: 'Puntuación vital y puntuaciones de los ámbitos',
    lifeScoresLife: 'Puntuación vital',
    lifeScoresArea: 'Ámbito',
    lifeScoresSpan: 'Periodos',
    lifeScoresSpans_month: 'Meses',
    lifeScoresSpans_quarter: 'Trimestres',
    lifeScoresSpans_year: 'Años',
    lifeScoresSpan_month: 'Mes',
    lifeScoresSpan_quarter: 'Trimestre',
    lifeScoresSpan_year: 'Año',
    lifeScoresBy_month: 'Puntuaciones mes a mes',
    lifeScoresBy_quarter: 'Puntuaciones trimestre a trimestre',
    lifeScoresBy_year: 'Puntuaciones año a año',
    lifeScoresNoneYet: 'Todavía no hay puntuación en estos periodos.',
    lifeScoreOutOf: '{score} de 10',
    lifeWheelTitle: 'Rueda de la vida',
    lifeWheelHelp: 'Cada radio es un ámbito, de 0 en el centro a 10 en el borde. Compara cualquier periodo con otro, como este año con el anterior.',
    lifeWheelPeriod: 'Periodo',
    lifeWheelCompare: 'Comparar con',
    lifeWheelCompareNone: 'Nada',
    lifeWheelChange: 'Cambio',
    lifeWheelFewAreas: 'La rueda necesita tres ámbitos con puntuación. Aquí tienes las puntuaciones en una tabla.',
    lifeScoreWeightArea: 'Peso en la puntuación vital',
    lifeScoreWeightMetric: 'Peso en la puntuación del ámbito',
    lifeScoreWeightNone: 'No cuenta',
    lifeScoreWeightUsual: '{weight} (tanto como los demás)',
    lifeScoreWeightTimes: '{weight} veces más',
    lifeScoreWeightAreaHelp: 'Cuánto cuenta este ámbito en tu puntuación vital.',
    lifeScoreWeightMetricHelp: 'Cuánto cuenta este indicador en la puntuación de su ámbito.',
    lifeScoresMedian: 'Mediana',
    lifeScoresDeviation: 'Desviación típica',
    lifeScoresQuarter: 'Trimestre',
    lifeScoresByQuarter: '{name} por trimestre',
    lifeChartMoving: 'Media móvil',
    lifeChartMovingNone: 'Ninguna',
    lifeChartMovingOver: 'De {count} periodos',
    lifeChartMovingAverage: 'Media móvil ({count} periodos)',
    lifeRecordLatest: 'Último récord',
    lifeRecordBest_month: '{period}: tu mejor mes de {count}',
    lifeRecordBest_quarter: '{period}: tu mejor trimestre de {count}',
    lifeRecordBest_year: '{period}: tu mejor año de {count}',
    lifeRecordRank_month: '{period}: tu {rank} mejor mes de {count}',
    lifeRecordRank_quarter: '{period}: tu {rank} mejor trimestre de {count}',
    lifeRecordRank_year: '{period}: tu {rank} mejor año de {count}',
    lifeOrdinal_one: '{rank}.º',
    lifeOrdinal_two: '{rank}.º',
    lifeOrdinal_few: '{rank}.º',
    lifeOrdinal_other: '{rank}.º',
    lifeRecordsStatsTitle: 'Récords vitales',
    lifeRecordsStatsHelp: 'Los indicadores cuyo último periodo estuvo entre sus tres mejores.',
    lifeRecordsStatsEmpty: 'El último periodo de ningún indicador está todavía entre sus tres mejores.',
  },
};
