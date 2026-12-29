import type { Language } from './translations';

/**
 * Life tracking slice 10: roll-ups of daily and weekly metrics into months and years, metrics fed by a log of any area,
 * and their cells.
 */
export type LifeRollupsTranslationKey =
  | 'lifeMetricTypeLog'
  | 'lifeMetricRollup'
  | 'lifeRollupNone'
  | 'lifeRollup_average'
  | 'lifeRollup_sum'
  | 'lifeRollup_min'
  | 'lifeRollup_max'
  | 'lifeRollup_last'
  | 'lifeRollup_count'
  | 'lifeRollupHelp'
  | 'lifeRollupMonth'
  | 'lifeRollupYear'
  | 'lifeRollupLegend'
  | 'lifeRollupSummary'
  | 'lifeCellRolledUp'
  | 'lifeCellRolledUpRead'
  | 'lifeCellRolledUpNone'
  | 'lifeLogFeedLog'
  | 'lifeLogFeedMeasure'
  | 'lifeLogFeedCount'
  | 'lifeLogFeedSum'
  | 'lifeLogFeedFilter'
  | 'lifeLogFeedFilterAll'
  | 'lifeLogFeedFilterValue'
  | 'lifeLogFeedChoose'
  | 'lifeLogFeedNone'
  | 'lifeLogFeedRequired'
  | 'lifeLogFeedHelp'
  | 'lifeLogFeedNoCheckIn'
  | 'lifeLogFeedShownCount'
  | 'lifeLogFeedShownSum'
  | 'lifeLogFeedShownFilter'
  | 'lifeLogFeedByHand'
  | 'lifeCellFed'
  | 'lifeCellFedRead';

export const lifeRollupsTranslations: Record<Language, Record<LifeRollupsTranslationKey, string>> = {
  en: {
    lifeMetricTypeLog: 'From a log',
    lifeMetricRollup: 'Roll-up into months and years',
    lifeRollupNone: 'None',
    lifeRollup_average: 'Average',
    lifeRollup_sum: 'Sum',
    lifeRollup_min: 'Lowest',
    lifeRollup_max: 'Highest',
    lifeRollup_last: 'Latest',
    lifeRollup_count: 'Count of values',
    lifeRollupHelp: 'Each month and year then shows the roll-up of these values, in the grids and the scores, and a formula tracked less often can read this metric on its own, as its roll-up.',
    lifeRollupMonth: '{name}: {rollup} by month',
    lifeRollupYear: '{name}: {rollup} by year',
    lifeRollupLegend: 'Roll-up ({rollup}) of the values of {name} in each period, worked out from them.',
    lifeRollupSummary: 'Rolls up: {rollup}',
    lifeCellRolledUp: 'Rolled up from its values',
    lifeCellRolledUpRead: '{cell}: {value}, rolled up.',
    lifeCellRolledUpNone: '{cell}: no value to roll up.',
    lifeLogFeedLog: 'Log',
    lifeLogFeedMeasure: 'In each period',
    lifeLogFeedCount: 'Count the items',
    lifeLogFeedSum: 'Add up {field}',
    lifeLogFeedFilter: 'Only items where',
    lifeLogFeedFilterAll: 'All items',
    lifeLogFeedFilterValue: 'Matches',
    lifeLogFeedChoose: 'Choose a log',
    lifeLogFeedNone: 'Add a log to one of your areas first: its items will feed this metric.',
    lifeLogFeedRequired: 'Choose the log that feeds this metric.',
    lifeLogFeedHelp: 'Each period counts or adds up the log’s items done or under way that began in it, whatever their area. A period without any takes a value you type, like a year before you kept the log.',
    lifeLogFeedNoCheckIn: 'A metric fed by a log adds itself up: the check-in does not ask for it.',
    lifeLogFeedShownCount: 'From {log}: its items counted',
    lifeLogFeedShownSum: 'From {log}: sum of {field}',
    lifeLogFeedShownFilter: '{summary} ({field}: {value})',
    lifeLogFeedByHand: 'A period without items in the log takes a value you type.',
    lifeCellFed: 'Added up from the log',
    lifeCellFedRead: '{cell}: {value}, added up from the log.',
  },
  fr: {
    lifeMetricTypeLog: 'Alimenté par un carnet',
    lifeMetricRollup: 'Synthèse par mois et par année',
    lifeRollupNone: 'Aucune',
    lifeRollup_average: 'Moyenne',
    lifeRollup_sum: 'Somme',
    lifeRollup_min: 'La plus basse',
    lifeRollup_max: 'La plus haute',
    lifeRollup_last: 'La dernière',
    lifeRollup_count: 'Nombre de valeurs',
    lifeRollupHelp: 'Chaque mois et chaque année montrent alors la synthèse de ces valeurs, dans les grilles et les scores, et une formule suivie moins souvent peut lire cet indicateur seul, comme sa synthèse.',
    lifeRollupMonth: '{name} : {rollup} par mois',
    lifeRollupYear: '{name} : {rollup} par année',
    lifeRollupLegend: 'Synthèse ({rollup}) des valeurs de {name} de chaque période, calculée à partir d’elles.',
    lifeRollupSummary: 'Synthèse : {rollup}',
    lifeCellRolledUp: 'Synthèse de ses valeurs',
    lifeCellRolledUpRead: '{cell} : {value}, synthèse.',
    lifeCellRolledUpNone: '{cell} : aucune valeur à synthétiser.',
    lifeLogFeedLog: 'Carnet',
    lifeLogFeedMeasure: 'Pour chaque période',
    lifeLogFeedCount: 'Compter les éléments',
    lifeLogFeedSum: 'Additionner {field}',
    lifeLogFeedFilter: 'Uniquement quand',
    lifeLogFeedFilterAll: 'Tous les éléments',
    lifeLogFeedFilterValue: 'Correspond à',
    lifeLogFeedChoose: 'Choisissez un carnet',
    lifeLogFeedNone: 'Ajoutez d’abord un carnet à l’un de vos domaines : ses éléments alimenteront cet indicateur.',
    lifeLogFeedRequired: 'Choisissez le carnet qui alimente cet indicateur.',
    lifeLogFeedHelp: 'Chaque période compte ou additionne les éléments du carnet faits ou en cours qui y ont commencé, quel que soit leur domaine. Une période sans élément prend une valeur que vous saisissez, comme une année d’avant le carnet.',
    lifeLogFeedNoCheckIn: 'Un indicateur alimenté par un carnet s’additionne lui-même : le point ne le demande pas.',
    lifeLogFeedShownCount: 'Depuis {log} : ses éléments comptés',
    lifeLogFeedShownSum: 'Depuis {log} : somme de {field}',
    lifeLogFeedShownFilter: '{summary} ({field} : {value})',
    lifeLogFeedByHand: 'Une période sans élément dans le carnet prend une valeur que vous saisissez.',
    lifeCellFed: 'Additionné depuis le carnet',
    lifeCellFedRead: '{cell} : {value}, additionné depuis le carnet.',
  },
  es: {
    lifeMetricTypeLog: 'Desde un registro',
    lifeMetricRollup: 'Resumen por meses y años',
    lifeRollupNone: 'Ninguno',
    lifeRollup_average: 'Media',
    lifeRollup_sum: 'Suma',
    lifeRollup_min: 'Mínimo',
    lifeRollup_max: 'Máximo',
    lifeRollup_last: 'Último',
    lifeRollup_count: 'Número de valores',
    lifeRollupHelp: 'Cada mes y cada año muestran entonces el resumen de estos valores, en las cuadrículas y las puntuaciones, y una fórmula que se sigue con menos frecuencia puede leer este indicador solo, como su resumen.',
    lifeRollupMonth: '{name}: {rollup} por mes',
    lifeRollupYear: '{name}: {rollup} por año',
    lifeRollupLegend: 'Resumen ({rollup}) de los valores de {name} de cada periodo, calculado a partir de ellos.',
    lifeRollupSummary: 'Resumen: {rollup}',
    lifeCellRolledUp: 'Resumen de sus valores',
    lifeCellRolledUpRead: '{cell}: {value}, resumen.',
    lifeCellRolledUpNone: '{cell}: ningún valor que resumir.',
    lifeLogFeedLog: 'Registro',
    lifeLogFeedMeasure: 'En cada periodo',
    lifeLogFeedCount: 'Contar los elementos',
    lifeLogFeedSum: 'Sumar {field}',
    lifeLogFeedFilter: 'Solo cuando',
    lifeLogFeedFilterAll: 'Todos los elementos',
    lifeLogFeedFilterValue: 'Coincide con',
    lifeLogFeedChoose: 'Elige un registro',
    lifeLogFeedNone: 'Añade primero un registro a uno de tus ámbitos: sus elementos alimentarán este indicador.',
    lifeLogFeedRequired: 'Elige el registro que alimenta este indicador.',
    lifeLogFeedHelp: 'Cada periodo cuenta o suma los elementos del registro hechos o en curso que empezaron en él, sea cual sea su ámbito. Un periodo sin ninguno toma un valor que escribes tú, como un año anterior al registro.',
    lifeLogFeedNoCheckIn: 'Un indicador alimentado por un registro se suma solo: el repaso no lo pide.',
    lifeLogFeedShownCount: 'Desde {log}: sus elementos contados',
    lifeLogFeedShownSum: 'Desde {log}: suma de {field}',
    lifeLogFeedShownFilter: '{summary} ({field}: {value})',
    lifeLogFeedByHand: 'Un periodo sin elementos en el registro toma un valor que escribes tú.',
    lifeCellFed: 'Sumado desde el registro',
    lifeCellFedRead: '{cell}: {value}, sumado desde el registro.',
  },
};
