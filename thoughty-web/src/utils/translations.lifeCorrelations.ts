import type { Language } from './translations';

/**
 * Life tracking slice 15 (ADR 0029 › Correlations): what moves together across the writer's metrics, moods, writing and
 * tags, as the strongest links in words, a matrix and scatter plots, without AI.
 */
export type LifeCorrelationsTranslationKey =
  | 'lifeCorrelationsTitle'
  | 'lifeCorrelationsIntro'
  | 'lifeCorrelationsOpen'
  | 'lifeCorrelationsHint'
  | 'lifeCorrelationsEmpty'
  | 'lifeCorrelationsJournalFailed'
  | 'lifeCorrelationsLinksTitle'
  | 'lifeCorrelationsLinksNone'
  | 'lifeCorrelationsTogether'
  | 'lifeCorrelationsOpposite'
  | 'lifeCorrelationsReading'
  | 'lifeCorrelationsOver_month_one'
  | 'lifeCorrelationsOver_month_other'
  | 'lifeCorrelationsOver_quarter_one'
  | 'lifeCorrelationsOver_quarter_other'
  | 'lifeCorrelationsOver_year_one'
  | 'lifeCorrelationsOver_year_other'
  | 'lifeCorrelationsStrength_none'
  | 'lifeCorrelationsStrength_weak'
  | 'lifeCorrelationsStrength_moderate'
  | 'lifeCorrelationsStrength_strong'
  | 'lifeCorrelationsShow'
  | 'lifeCorrelationsShowPair'
  | 'lifeCorrelationsMatrixTitle'
  | 'lifeCorrelationsMatrixHint'
  | 'lifeCorrelationsMatrixOf'
  | 'lifeCorrelationsMatrixCaption'
  | 'lifeCorrelationsJournal'
  | 'lifeCorrelationsCell'
  | 'lifeCorrelationsTooFew'
  | 'lifeCorrelationsScatterSection'
  | 'lifeCorrelationsScatterTitle'
  | 'lifeCorrelationsScatterNone'
  | 'lifeCorrelationsScatterTooFew'
  | 'lifeCorrelationsScatterRanges'
  | 'lifeCorrelations_mood'
  | 'lifeCorrelations_writingDays'
  | 'lifeCorrelations_words'
  | 'lifeCorrelationsTag'
  | 'lifeCorrelationsNamed';

export const lifeCorrelationsTranslations: Record<Language, Record<LifeCorrelationsTranslationKey, string>> = {
  en: {
    lifeCorrelationsTitle: 'Correlations',
    lifeCorrelationsIntro: 'See which parts of your life move together: your metrics, your moods, how much you write and your tags, month by month, quarter by quarter or year by year.',
    lifeCorrelationsOpen: 'Correlations',
    lifeCorrelationsHint: 'A correlation says that two things went up and down together, not that one caused the other. It runs from -1 (one high when the other is low) to 1 (high together), over the periods both have a value.',
    lifeCorrelationsEmpty: 'Nothing to compare yet. Track a few metrics holding numbers, or write with your mood, for six periods or more.',
    lifeCorrelationsJournalFailed: 'Your journal’s moods and writing could not be read, so only your metrics are compared.',
    lifeCorrelationsLinksTitle: 'Strongest links',
    lifeCorrelationsLinksNone: 'Nothing moves together clearly yet. A link shows once a correlation reaches 0.3 either way, over six periods or more.',
    lifeCorrelationsTogether: '{x} and {y} tend to rise and fall together.',
    lifeCorrelationsOpposite: 'When {x} is higher, {y} tends to be lower.',
    lifeCorrelationsReading: '{strength}: r = {r} over {over}.',
    lifeCorrelationsOver_month_one: '{count} month',
    lifeCorrelationsOver_month_other: '{count} months',
    lifeCorrelationsOver_quarter_one: '{count} quarter',
    lifeCorrelationsOver_quarter_other: '{count} quarters',
    lifeCorrelationsOver_year_one: '{count} year',
    lifeCorrelationsOver_year_other: '{count} years',
    lifeCorrelationsStrength_none: 'Hardly linked',
    lifeCorrelationsStrength_weak: 'Weakly linked',
    lifeCorrelationsStrength_moderate: 'Moderately linked',
    lifeCorrelationsStrength_strong: 'Strongly linked',
    lifeCorrelationsShow: 'Scatter plot',
    lifeCorrelationsShowPair: 'Scatter plot of {y} against {x}',
    lifeCorrelationsMatrixTitle: 'Correlation matrix',
    lifeCorrelationsMatrixHint: 'Each cell is the correlation of its row and its column: + when they rise together, - when one falls as the other rises. Press a cell for its scatter plot.',
    lifeCorrelationsMatrixOf: 'Compare',
    lifeCorrelationsMatrixCaption: 'Correlations in {group}',
    lifeCorrelationsJournal: 'Your journal',
    lifeCorrelationsCell: '{x} and {y}. {reading}',
    lifeCorrelationsTooFew: 'Too few periods with both',
    lifeCorrelationsScatterSection: 'Scatter plot',
    lifeCorrelationsScatterTitle: '{y} against {x}',
    lifeCorrelationsScatterNone: 'These two have no period in common yet.',
    lifeCorrelationsScatterTooFew: 'Too few periods with both, or one that never changes, to read a correlation.',
    lifeCorrelationsScatterRanges: 'Each dot is a period. {x} goes from {xLow} to {xHigh}, {y} from {yLow} to {yHigh}; the dashed line follows the dots as closely as a straight line can.',
    lifeCorrelations_mood: 'Mood',
    lifeCorrelations_writingDays: 'Days written',
    lifeCorrelations_words: 'Words written',
    lifeCorrelationsTag: 'Entries tagged {tag}',
    lifeCorrelationsNamed: '{name} ({area})',
  },
  fr: {
    lifeCorrelationsTitle: 'Corrélations',
    lifeCorrelationsIntro: 'Voyez quelles parts de votre vie évoluent ensemble : vos indicateurs, vos humeurs, ce que vous écrivez et vos tags, mois par mois, trimestre par trimestre ou année par année.',
    lifeCorrelationsOpen: 'Corrélations',
    lifeCorrelationsHint: 'Une corrélation dit que deux choses ont monté et baissé ensemble, pas que l’une a causé l’autre. Elle va de -1 (l’une haute quand l’autre est basse) à 1 (hautes ensemble), sur les périodes où les deux ont une valeur.',
    lifeCorrelationsEmpty: 'Rien à comparer pour l’instant. Suivez quelques indicateurs chiffrés, ou écrivez en notant votre humeur, pendant six périodes ou plus.',
    lifeCorrelationsJournalFailed: 'Les humeurs et l’écriture de votre journal n’ont pas pu être lues : seuls vos indicateurs sont comparés.',
    lifeCorrelationsLinksTitle: 'Liens les plus forts',
    lifeCorrelationsLinksNone: 'Rien n’évolue encore nettement ensemble. Un lien apparaît dès qu’une corrélation atteint 0,3 dans un sens ou dans l’autre, sur six périodes ou plus.',
    lifeCorrelationsTogether: '{x} et {y} ont tendance à monter et baisser ensemble.',
    lifeCorrelationsOpposite: 'Quand {x} est plus haut, {y} a tendance à être plus bas.',
    lifeCorrelationsReading: '{strength} : r = {r} sur {over}.',
    lifeCorrelationsOver_month_one: '{count} mois',
    lifeCorrelationsOver_month_other: '{count} mois',
    lifeCorrelationsOver_quarter_one: '{count} trimestre',
    lifeCorrelationsOver_quarter_other: '{count} trimestres',
    lifeCorrelationsOver_year_one: '{count} an',
    lifeCorrelationsOver_year_other: '{count} ans',
    lifeCorrelationsStrength_none: 'À peine liés',
    lifeCorrelationsStrength_weak: 'Faiblement liés',
    lifeCorrelationsStrength_moderate: 'Moyennement liés',
    lifeCorrelationsStrength_strong: 'Fortement liés',
    lifeCorrelationsShow: 'Nuage de points',
    lifeCorrelationsShowPair: 'Nuage de points de {y} selon {x}',
    lifeCorrelationsMatrixTitle: 'Matrice de corrélation',
    lifeCorrelationsMatrixHint: 'Chaque case est la corrélation de sa ligne et de sa colonne : + quand elles montent ensemble, - quand l’une baisse pendant que l’autre monte. Appuyez sur une case pour son nuage de points.',
    lifeCorrelationsMatrixOf: 'Comparer',
    lifeCorrelationsMatrixCaption: 'Corrélations de {group}',
    lifeCorrelationsJournal: 'Votre journal',
    lifeCorrelationsCell: '{x} et {y}. {reading}',
    lifeCorrelationsTooFew: 'Trop peu de périodes avec les deux',
    lifeCorrelationsScatterSection: 'Nuage de points',
    lifeCorrelationsScatterTitle: '{y} selon {x}',
    lifeCorrelationsScatterNone: 'Ces deux-là n’ont encore aucune période en commun.',
    lifeCorrelationsScatterTooFew: 'Trop peu de périodes avec les deux, ou une valeur qui ne change jamais, pour lire une corrélation.',
    lifeCorrelationsScatterRanges: 'Chaque point est une période. {x} va de {xLow} à {xHigh}, {y} de {yLow} à {yHigh} ; la ligne en tirets suit les points d’aussi près qu’une droite le peut.',
    lifeCorrelations_mood: 'Humeur',
    lifeCorrelations_writingDays: 'Jours d’écriture',
    lifeCorrelations_words: 'Mots écrits',
    lifeCorrelationsTag: 'Entrées avec le tag {tag}',
    lifeCorrelationsNamed: '{name} ({area})',
  },
  es: {
    lifeCorrelationsTitle: 'Correlaciones',
    lifeCorrelationsIntro: 'Mira qué partes de tu vida cambian juntas: tus indicadores, tus estados de ánimo, cuánto escribes y tus etiquetas, mes a mes, trimestre a trimestre o año a año.',
    lifeCorrelationsOpen: 'Correlaciones',
    lifeCorrelationsHint: 'Una correlación dice que dos cosas subieron y bajaron juntas, no que una causara la otra. Va de -1 (una alta cuando la otra está baja) a 1 (altas a la vez), en los periodos en que ambas tienen un valor.',
    lifeCorrelationsEmpty: 'Todavía no hay nada que comparar. Sigue algunos indicadores con números, o escribe anotando tu estado de ánimo, durante seis periodos o más.',
    lifeCorrelationsJournalFailed: 'No se pudieron leer los estados de ánimo ni la escritura de tu diario, así que solo se comparan tus indicadores.',
    lifeCorrelationsLinksTitle: 'Relaciones más fuertes',
    lifeCorrelationsLinksNone: 'Todavía nada cambia claramente a la vez. Una relación aparece cuando una correlación llega a 0,3 en un sentido u otro, en seis periodos o más.',
    lifeCorrelationsTogether: '{x} y {y} suelen subir y bajar juntos.',
    lifeCorrelationsOpposite: 'Cuando {x} es más alto, {y} suele ser más bajo.',
    lifeCorrelationsReading: '{strength}: r = {r} en {over}.',
    lifeCorrelationsOver_month_one: '{count} mes',
    lifeCorrelationsOver_month_other: '{count} meses',
    lifeCorrelationsOver_quarter_one: '{count} trimestre',
    lifeCorrelationsOver_quarter_other: '{count} trimestres',
    lifeCorrelationsOver_year_one: '{count} año',
    lifeCorrelationsOver_year_other: '{count} años',
    lifeCorrelationsStrength_none: 'Apenas relacionados',
    lifeCorrelationsStrength_weak: 'Débilmente relacionados',
    lifeCorrelationsStrength_moderate: 'Moderadamente relacionados',
    lifeCorrelationsStrength_strong: 'Fuertemente relacionados',
    lifeCorrelationsShow: 'Diagrama de dispersión',
    lifeCorrelationsShowPair: 'Diagrama de dispersión de {y} frente a {x}',
    lifeCorrelationsMatrixTitle: 'Matriz de correlación',
    lifeCorrelationsMatrixHint: 'Cada celda es la correlación de su fila y su columna: + cuando suben juntas, - cuando una baja mientras la otra sube. Pulsa una celda para ver su diagrama de dispersión.',
    lifeCorrelationsMatrixOf: 'Comparar',
    lifeCorrelationsMatrixCaption: 'Correlaciones de {group}',
    lifeCorrelationsJournal: 'Tu diario',
    lifeCorrelationsCell: '{x} y {y}. {reading}',
    lifeCorrelationsTooFew: 'Muy pocos periodos con ambos',
    lifeCorrelationsScatterSection: 'Diagrama de dispersión',
    lifeCorrelationsScatterTitle: '{y} frente a {x}',
    lifeCorrelationsScatterNone: 'Estos dos todavía no tienen ningún periodo en común.',
    lifeCorrelationsScatterTooFew: 'Muy pocos periodos con ambos, o uno que nunca cambia, para leer una correlación.',
    lifeCorrelationsScatterRanges: 'Cada punto es un periodo. {x} va de {xLow} a {xHigh} y {y} de {yLow} a {yHigh}; la línea discontinua sigue los puntos tan de cerca como puede una recta.',
    lifeCorrelations_mood: 'Estado de ánimo',
    lifeCorrelations_writingDays: 'Días escritos',
    lifeCorrelations_words: 'Palabras escritas',
    lifeCorrelationsTag: 'Entradas con la etiqueta {tag}',
    lifeCorrelationsNamed: '{name} ({area})',
  },
};
