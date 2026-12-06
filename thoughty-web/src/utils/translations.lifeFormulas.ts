import type { Language } from './translations';

/**
 * Life tracking slice 9 (ADR 0031): formula metrics, their editor with its suggestions, problems and preview, the
 * functions it offers, and calculated cells.
 */
export type LifeFormulasTranslationKey =
  | 'lifeMetricTypeFormula'
  | 'lifeFormula'
  | 'lifeFormulaHelp'
  | 'lifeFormulaPlaceholder'
  | 'lifeFormulaSuggestions'
  | 'lifeFormulaAt'
  | 'lifeFormulaPreview'
  | 'lifeFormulaPreviewItem'
  | 'lifeFormulaPreviewEmpty'
  | 'lifeFormulaFunctions'
  | 'lifeFormulaRules'
  | 'lifeFormulaNoCheckIn'
  | 'lifeFormulaShown'
  | 'lifeFormulaReads'
  | 'lifeCellCalculated'
  | 'lifeCellCalculatedRead'
  | 'lifeCellCalculatedNone'
  | 'lifeFormulaEmpty'
  | 'lifeFormulaUnclosed'
  | 'lifeFormulaUnexpected'
  | 'lifeFormulaExpected'
  | 'lifeFormulaEnd'
  | 'lifeFormulaTrailing'
  | 'lifeFormulaUnknownFunction'
  | 'lifeFormulaArgumentsSingle'
  | 'lifeFormulaArgumentsMany'
  | 'lifeFormulaArgumentsRange'
  | 'lifeFormulaUnknownMetric'
  | 'lifeFormulaSelf'
  | 'lifeFormulaNotNumbers'
  | 'lifeFormulaTooOften'
  | 'lifeFormulaRoundDigits'
  | 'lifeFormulaLoop'
  | 'lifeFormulaTooLong'
  | 'lifeFormulaTooDeep'
  | 'lifeFormulaSyntax_sum'
  | 'lifeFormulaFunction_sum'
  | 'lifeFormulaSyntax_average'
  | 'lifeFormulaFunction_average'
  | 'lifeFormulaSyntax_min'
  | 'lifeFormulaFunction_min'
  | 'lifeFormulaSyntax_max'
  | 'lifeFormulaFunction_max'
  | 'lifeFormulaSyntax_count'
  | 'lifeFormulaFunction_count'
  | 'lifeFormulaSyntax_last'
  | 'lifeFormulaFunction_last'
  | 'lifeFormulaSyntax_ratio'
  | 'lifeFormulaFunction_ratio'
  | 'lifeFormulaSyntax_change'
  | 'lifeFormulaFunction_change'
  | 'lifeFormulaSyntax_previous'
  | 'lifeFormulaFunction_previous'
  | 'lifeFormulaSyntax_running'
  | 'lifeFormulaFunction_running'
  | 'lifeFormulaSyntax_round'
  | 'lifeFormulaFunction_round'
  | 'lifeFormulaSyntax_abs'
  | 'lifeFormulaFunction_abs';

export const lifeFormulasTranslations: Record<Language, Record<LifeFormulasTranslationKey, string>> = {
  en: {
    lifeMetricTypeFormula: 'Calculated (formula)',
    lifeFormula: 'Formula',
    lifeFormulaHelp: 'Name the area’s metrics in brackets, like [Savings], and another area’s after it, like [Finances › Savings]: type [ to choose one. Use + - * / and parentheses, numbers with a point (0.5), and the functions below.',
    lifeFormulaPlaceholder: 'ratio([Savings], [Income]) * 100',
    lifeFormulaSuggestions: 'Metrics and functions',
    lifeFormulaAt: '(character {at})',
    lifeFormulaPreview: 'With your values so far:',
    lifeFormulaPreviewItem: '{period}: {value}',
    lifeFormulaPreviewEmpty: 'No value yet: the metrics it reads have none in its periods.',
    lifeFormulaFunctions: 'Functions',
    lifeFormulaRules: 'A period without a value, or not applicable, gives no value, except inside sum, average, min, max, count and last, which leave it out. A metric tracked more often than the formula is read inside one of these, as all its values of the period, or on its own when it rolls up, as its roll-up of the period. A division by zero gives no value.',
    lifeFormulaNoCheckIn: 'A calculated metric works its values out from the others: the check-in does not ask for it.',
    lifeFormulaShown: '= {formula}',
    lifeFormulaReads: 'Calculated: {formula}',
    lifeCellCalculated: 'Calculated from other metrics',
    lifeCellCalculatedRead: '{cell}: {value}, calculated.',
    lifeCellCalculatedNone: '{cell}: no value, calculated from other metrics.',
    lifeFormulaEmpty: 'Write the formula.',
    lifeFormulaUnclosed: 'A [ is never closed: end the metric’s name with ].',
    lifeFormulaUnexpected: '“{text}” is not expected here.',
    lifeFormulaExpected: '“{text}” is missing here.',
    lifeFormulaEnd: 'The formula ends too soon.',
    lifeFormulaTrailing: 'Something follows the end of the formula: an operation may be missing.',
    lifeFormulaUnknownFunction: 'There is no function “{name}”.',
    lifeFormulaArgumentsSingle: '{name} takes one value between its parentheses.',
    lifeFormulaArgumentsMany: '{name} takes {count} values between its parentheses, separated by commas.',
    lifeFormulaArgumentsRange: '{name} takes {count} to {max} values between its parentheses, separated by commas.',
    lifeFormulaUnknownMetric: 'No metric is named “{name}”: name another area’s after its area, like [Finances › Savings].',
    lifeFormulaSelf: 'A formula cannot read its own metric.',
    lifeFormulaNotNumbers: '{name} has no number to calculate with: a choice or a text cannot be read.',
    lifeFormulaTooOften: '{name} is tracked more often than the formula: read it inside sum, average, min, max, count or last, or give it a roll-up.',
    lifeFormulaRoundDigits: 'round keeps a whole number of decimals, from 0 to {max}.',
    lifeFormulaLoop: 'This formula would read itself through {name}.',
    lifeFormulaTooLong: 'This formula is too long: {count} characters at most once the names are left out.',
    lifeFormulaTooDeep: 'This formula nests too many parentheses.',
    lifeFormulaSyntax_sum: 'sum(value, …)',
    lifeFormulaFunction_sum: 'Adds the values up, leaving out those missing; a metric tracked more often adds up all its values of the period.',
    lifeFormulaSyntax_average: 'average(value, …)',
    lifeFormulaFunction_average: 'The average of the values there are.',
    lifeFormulaSyntax_min: 'min(value, …)',
    lifeFormulaFunction_min: 'The lowest of the values.',
    lifeFormulaSyntax_max: 'max(value, …)',
    lifeFormulaFunction_max: 'The highest of the values.',
    lifeFormulaSyntax_count: 'count(metric)',
    lifeFormulaFunction_count: 'How many values the period has (0 when none).',
    lifeFormulaSyntax_last: 'last(metric)',
    lifeFormulaFunction_last: 'The latest value of the period: a balance at the end of the year.',
    lifeFormulaSyntax_ratio: 'ratio(part, whole)',
    lifeFormulaFunction_ratio: 'The first value divided by the second, none when the second is zero.',
    lifeFormulaSyntax_change: 'change(value)',
    lifeFormulaFunction_change: 'The value less the one of the period before.',
    lifeFormulaSyntax_previous: 'previous(value)',
    lifeFormulaFunction_previous: 'The value of the period before.',
    lifeFormulaSyntax_running: 'running(value)',
    lifeFormulaFunction_running: 'The values added up from the first period to this one.',
    lifeFormulaSyntax_round: 'round(value, decimals)',
    lifeFormulaFunction_round: 'The value rounded, to whole numbers or to some decimals (0 to 6).',
    lifeFormulaSyntax_abs: 'abs(value)',
    lifeFormulaFunction_abs: 'The value without its sign.',
  },
  fr: {
    lifeMetricTypeFormula: 'Calculé (formule)',
    lifeFormula: 'Formule',
    lifeFormulaHelp: 'Nommez les indicateurs du domaine entre crochets, comme [Épargne], et ceux d’un autre domaine après son nom, comme [Finances › Épargne] : tapez [ pour en choisir un. Utilisez + - * / et des parenthèses, des nombres avec un point (0.5) et les fonctions ci-dessous.',
    lifeFormulaPlaceholder: 'ratio([Épargne], [Revenus]) * 100',
    lifeFormulaSuggestions: 'Indicateurs et fonctions',
    lifeFormulaAt: '(caractère {at})',
    lifeFormulaPreview: 'Avec vos valeurs jusqu’ici :',
    lifeFormulaPreviewItem: '{period} : {value}',
    lifeFormulaPreviewEmpty: 'Aucune valeur pour l’instant : les indicateurs qu’elle lit n’en ont pas sur ses périodes.',
    lifeFormulaFunctions: 'Fonctions',
    lifeFormulaRules: 'Une période sans valeur, ou sans objet, ne donne pas de valeur, sauf dans sum, average, min, max, count et last, qui la laissent de côté. Un indicateur suivi plus souvent que la formule se lit dans l’une de ces fonctions, comme toutes ses valeurs de la période, ou seul quand il a une synthèse, comme sa synthèse de la période. Une division par zéro ne donne pas de valeur.',
    lifeFormulaNoCheckIn: 'Un indicateur calculé trouve ses valeurs à partir des autres : le point ne le demande pas.',
    lifeFormulaShown: '= {formula}',
    lifeFormulaReads: 'Calculé : {formula}',
    lifeCellCalculated: 'Calculé à partir d’autres indicateurs',
    lifeCellCalculatedRead: '{cell} : {value}, calculé.',
    lifeCellCalculatedNone: '{cell} : pas de valeur, calculé à partir d’autres indicateurs.',
    lifeFormulaEmpty: 'Écrivez la formule.',
    lifeFormulaUnclosed: 'Un [ n’est jamais fermé : terminez le nom de l’indicateur par ].',
    lifeFormulaUnexpected: '« {text} » n’est pas attendu ici.',
    lifeFormulaExpected: 'Il manque « {text} » ici.',
    lifeFormulaEnd: 'La formule s’arrête trop tôt.',
    lifeFormulaTrailing: 'Quelque chose suit la fin de la formule : il manque peut-être une opération.',
    lifeFormulaUnknownFunction: 'Il n’y a pas de fonction « {name} ».',
    lifeFormulaArgumentsSingle: '{name} prend une valeur entre ses parenthèses.',
    lifeFormulaArgumentsMany: '{name} prend {count} valeurs entre ses parenthèses, séparées par des virgules.',
    lifeFormulaArgumentsRange: '{name} prend de {count} à {max} valeurs entre ses parenthèses, séparées par des virgules.',
    lifeFormulaUnknownMetric: 'Aucun indicateur ne s’appelle « {name} » : nommez celui d’un autre domaine après son domaine, comme [Finances › Épargne].',
    lifeFormulaSelf: 'Une formule ne peut pas lire son propre indicateur.',
    lifeFormulaNotNumbers: '{name} n’a pas de nombre à calculer : un choix ou un texte ne se lit pas.',
    lifeFormulaTooOften: '{name} est suivi plus souvent que la formule : lisez-le dans sum, average, min, max, count ou last, ou donnez-lui une synthèse.',
    lifeFormulaRoundDigits: 'round garde un nombre entier de décimales, de 0 à {max}.',
    lifeFormulaLoop: 'Cette formule se lirait elle-même à travers {name}.',
    lifeFormulaTooLong: 'Cette formule est trop longue : {count} caractères au plus sans les noms.',
    lifeFormulaTooDeep: 'Cette formule imbrique trop de parenthèses.',
    lifeFormulaSyntax_sum: 'sum(valeur, …)',
    lifeFormulaFunction_sum: 'Additionne les valeurs, sans celles qui manquent ; un indicateur suivi plus souvent additionne toutes ses valeurs de la période.',
    lifeFormulaSyntax_average: 'average(valeur, …)',
    lifeFormulaFunction_average: 'La moyenne des valeurs présentes.',
    lifeFormulaSyntax_min: 'min(valeur, …)',
    lifeFormulaFunction_min: 'La plus petite des valeurs.',
    lifeFormulaSyntax_max: 'max(valeur, …)',
    lifeFormulaFunction_max: 'La plus grande des valeurs.',
    lifeFormulaSyntax_count: 'count(indicateur)',
    lifeFormulaFunction_count: 'Combien de valeurs la période compte (0 sans aucune).',
    lifeFormulaSyntax_last: 'last(indicateur)',
    lifeFormulaFunction_last: 'La dernière valeur de la période : un solde en fin d’année.',
    lifeFormulaSyntax_ratio: 'ratio(partie, total)',
    lifeFormulaFunction_ratio: 'La première valeur divisée par la seconde, aucune quand la seconde vaut zéro.',
    lifeFormulaSyntax_change: 'change(valeur)',
    lifeFormulaFunction_change: 'La valeur moins celle de la période précédente.',
    lifeFormulaSyntax_previous: 'previous(valeur)',
    lifeFormulaFunction_previous: 'La valeur de la période précédente.',
    lifeFormulaSyntax_running: 'running(valeur)',
    lifeFormulaFunction_running: 'Les valeurs additionnées de la première période jusqu’à celle-ci.',
    lifeFormulaSyntax_round: 'round(valeur, décimales)',
    lifeFormulaFunction_round: 'La valeur arrondie, à l’unité ou à quelques décimales (0 à 6).',
    lifeFormulaSyntax_abs: 'abs(valeur)',
    lifeFormulaFunction_abs: 'La valeur sans son signe.',
  },
  es: {
    lifeMetricTypeFormula: 'Calculado (fórmula)',
    lifeFormula: 'Fórmula',
    lifeFormulaHelp: 'Nombra los indicadores del ámbito entre corchetes, como [Ahorro], y los de otro ámbito tras su nombre, como [Finanzas › Ahorro]: escribe [ para elegir uno. Usa + - * / y paréntesis, números con punto (0.5) y las funciones de abajo.',
    lifeFormulaPlaceholder: 'ratio([Ahorro], [Ingresos]) * 100',
    lifeFormulaSuggestions: 'Indicadores y funciones',
    lifeFormulaAt: '(carácter {at})',
    lifeFormulaPreview: 'Con tus valores hasta ahora:',
    lifeFormulaPreviewItem: '{period}: {value}',
    lifeFormulaPreviewEmpty: 'Aún no hay valores: los indicadores que lee no tienen ninguno en sus periodos.',
    lifeFormulaFunctions: 'Funciones',
    lifeFormulaRules: 'Un periodo sin valor, o que no aplica, no da valor, salvo dentro de sum, average, min, max, count y last, que lo dejan fuera. Un indicador que se sigue más a menudo que la fórmula se lee dentro de una de estas, como todos sus valores del periodo, o solo cuando tiene un resumen, como su resumen del periodo. Una división entre cero no da valor.',
    lifeFormulaNoCheckIn: 'Un indicador calculado obtiene sus valores de los demás: el repaso no lo pide.',
    lifeFormulaShown: '= {formula}',
    lifeFormulaReads: 'Calculado: {formula}',
    lifeCellCalculated: 'Calculado a partir de otros indicadores',
    lifeCellCalculatedRead: '{cell}: {value}, calculado.',
    lifeCellCalculatedNone: '{cell}: sin valor, calculado a partir de otros indicadores.',
    lifeFormulaEmpty: 'Escribe la fórmula.',
    lifeFormulaUnclosed: 'Un [ nunca se cierra: termina el nombre del indicador con ].',
    lifeFormulaUnexpected: '«{text}» no se espera aquí.',
    lifeFormulaExpected: 'Falta «{text}» aquí.',
    lifeFormulaEnd: 'La fórmula termina demasiado pronto.',
    lifeFormulaTrailing: 'Algo sigue al final de la fórmula: quizá falte una operación.',
    lifeFormulaUnknownFunction: 'No existe la función «{name}».',
    lifeFormulaArgumentsSingle: '{name} lleva un valor entre sus paréntesis.',
    lifeFormulaArgumentsMany: '{name} lleva {count} valores entre sus paréntesis, separados por comas.',
    lifeFormulaArgumentsRange: '{name} lleva de {count} a {max} valores entre sus paréntesis, separados por comas.',
    lifeFormulaUnknownMetric: 'Ningún indicador se llama «{name}»: nombra el de otro ámbito tras su ámbito, como [Finanzas › Ahorro].',
    lifeFormulaSelf: 'Una fórmula no puede leer su propio indicador.',
    lifeFormulaNotNumbers: '{name} no tiene número con el que calcular: una opción o un texto no se puede leer.',
    lifeFormulaTooOften: '{name} se sigue más a menudo que la fórmula: léelo dentro de sum, average, min, max, count o last, o dale un resumen.',
    lifeFormulaRoundDigits: 'round conserva un número entero de decimales, de 0 a {max}.',
    lifeFormulaLoop: 'Esta fórmula se leería a sí misma a través de {name}.',
    lifeFormulaTooLong: 'Esta fórmula es demasiado larga: {count} caracteres como máximo sin los nombres.',
    lifeFormulaTooDeep: 'Esta fórmula anida demasiados paréntesis.',
    lifeFormulaSyntax_sum: 'sum(valor, …)',
    lifeFormulaFunction_sum: 'Suma los valores, sin los que faltan; un indicador que se sigue más a menudo suma todos sus valores del periodo.',
    lifeFormulaSyntax_average: 'average(valor, …)',
    lifeFormulaFunction_average: 'La media de los valores que hay.',
    lifeFormulaSyntax_min: 'min(valor, …)',
    lifeFormulaFunction_min: 'El menor de los valores.',
    lifeFormulaSyntax_max: 'max(valor, …)',
    lifeFormulaFunction_max: 'El mayor de los valores.',
    lifeFormulaSyntax_count: 'count(indicador)',
    lifeFormulaFunction_count: 'Cuántos valores tiene el periodo (0 si no hay).',
    lifeFormulaSyntax_last: 'last(indicador)',
    lifeFormulaFunction_last: 'El último valor del periodo: un saldo al final del año.',
    lifeFormulaSyntax_ratio: 'ratio(parte, total)',
    lifeFormulaFunction_ratio: 'El primer valor dividido por el segundo, ninguno si el segundo es cero.',
    lifeFormulaSyntax_change: 'change(valor)',
    lifeFormulaFunction_change: 'El valor menos el del periodo anterior.',
    lifeFormulaSyntax_previous: 'previous(valor)',
    lifeFormulaFunction_previous: 'El valor del periodo anterior.',
    lifeFormulaSyntax_running: 'running(valor)',
    lifeFormulaFunction_running: 'Los valores sumados desde el primer periodo hasta este.',
    lifeFormulaSyntax_round: 'round(valor, decimales)',
    lifeFormulaFunction_round: 'El valor redondeado, a enteros o a algunos decimales (0 a 6).',
    lifeFormulaSyntax_abs: 'abs(valor)',
    lifeFormulaFunction_abs: 'El valor sin su signo.',
  },
};
