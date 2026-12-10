import type { Language } from './translations';

/** Life tracking's metrics (ADR 0029): their settings, and the grids where their values are recorded. */
export type LifeMetricsTranslationKey =
  | 'lifeMetrics'
  | 'lifeMetricsEmpty'
  | 'lifeMetricLimit'
  | 'lifeMetricAddTitle'
  | 'lifeMetricEditTitle'
  | 'lifeMetricName'
  | 'lifeMetricNamePlaceholder'
  | 'lifeMetricNameRequired'
  | 'lifeMetricType'
  | 'lifeMetricTypeRating'
  | 'lifeMetricTypeNumber'
  | 'lifeMetricFrequency'
  | 'lifeFrequencyMonth'
  | 'lifeFrequencyYear'
  | 'lifeMetricFixedHelp'
  | 'lifeMetricSubArea'
  | 'lifeMetricNoSubArea'
  | 'lifeMetricDirection'
  | 'lifeDirectionHigher'
  | 'lifeDirectionLower'
  | 'lifeDirectionNeutral'
  | 'lifeMetricScaleMin'
  | 'lifeMetricScaleMax'
  | 'lifeMetricScaleStep'
  | 'lifeValueRatingStep'
  | 'lifeMetricUnit'
  | 'lifeMetricUnitPlaceholder'
  | 'lifeMetricMin'
  | 'lifeMetricMax'
  | 'lifeMetricLabels'
  | 'lifeMetricLabelsTooMany'
  | 'lifeMetricLabelFor'
  | 'lifeMetricHelpText'
  | 'lifeMetricHelpTextPlaceholder'
  | 'lifeMetricScaleInvalid'
  | 'lifeMetricRangeInvalid'
  | 'lifeMetricAdd'
  | 'lifeMetricAdded'
  | 'lifeMetricSaved'
  | 'lifeMetricArchived'
  | 'lifeMetricRestored'
  | 'lifeMetricDeleted'
  | 'lifeMetricDeleteTitle'
  | 'lifeMetricDeleteMessage'
  | 'lifeMetricDeleteValuesMessage'
  | 'lifeArchivedMetrics'
  | 'lifeArchivedMetricsHelp'
  | 'lifeSummaryRating'
  | 'lifeValueCount_one'
  | 'lifeValueCount_other'
  | 'lifeValues'
  | 'lifeValuesEmpty'
  | 'lifeValuesHelp'
  | 'lifeEarlierYear'
  | 'lifeYear'
  | 'lifeMetric'
  | 'lifeYearlyMetrics'
  | 'lifeNotApplicableShort'
  | 'lifeValueNotANumber'
  | 'lifeValueRatingRange'
  | 'lifeValueBetween'
  | 'lifeValueAtLeast'
  | 'lifeValueAtMost'
  | 'lifeValueTooPrecise'
  | 'lifeValueTooLarge'
  | 'lifeValueSaved'
  | 'lifeValueCleared'
  | 'lifeValueSaveFailed';

export const lifeMetricsTranslations: Record<Language, Record<LifeMetricsTranslationKey, string>> = {
  en: {
    lifeMetrics: 'Metrics',
    lifeMetricsEmpty: 'No metrics yet. Add a rating, such as Happiness from 1 to 5, a number, such as Weight in kg, a duration, yes or no, a choice, how often, a trend or a text.',
    lifeMetricLimit: 'This area has {limit} metrics, the most it can have.',
    lifeMetricAddTitle: 'Add a metric',
    lifeMetricEditTitle: 'Edit {name}',
    lifeMetricName: 'Name',
    lifeMetricNamePlaceholder: 'Happiness',
    lifeMetricNameRequired: 'Give the metric a name.',
    lifeMetricType: 'Type',
    lifeMetricTypeRating: 'Rating',
    lifeMetricTypeNumber: 'Number',
    lifeMetricFrequency: 'Tracked',
    lifeFrequencyMonth: 'Monthly',
    lifeFrequencyYear: 'Yearly',
    lifeMetricFixedHelp: 'Values are recorded, so the type, how often it is tracked and a duration’s unit stay as they are.',
    lifeMetricSubArea: 'Sub-area',
    lifeMetricNoSubArea: 'No sub-area',
    lifeMetricDirection: 'Better when',
    lifeDirectionHigher: 'Higher is better',
    lifeDirectionLower: 'Lower is better',
    lifeDirectionNeutral: 'Neither is better',
    lifeMetricScaleMin: 'Lowest score',
    lifeMetricScaleMax: 'Highest score',
    lifeMetricScaleStep: 'Step (0.5 for halves)',
    lifeValueRatingStep: 'Type a score from {min} to {max} by steps of {step}.',
    lifeMetricUnit: 'Unit',
    lifeMetricUnitPlaceholder: 'kg, km, hours…',
    lifeMetricMin: 'Lowest allowed (optional)',
    lifeMetricMax: 'Highest allowed (optional)',
    lifeMetricLabels: 'Labels (optional)',
    lifeMetricLabelsTooMany: 'Labels can be given on scales of up to {count} scores.',
    lifeMetricLabelFor: 'Label for {value}',
    lifeMetricHelpText: 'Help text (optional)',
    lifeMetricHelpTextPlaceholder: 'What each score means, how to measure it',
    lifeMetricScaleInvalid: 'Use whole numbers, the lowest below the highest, at most 100 apart.',
    lifeMetricRangeInvalid: 'Use numbers, with the lowest not above the highest.',
    lifeMetricAdd: 'Add metric',
    lifeMetricAdded: '{name} added.',
    lifeMetricSaved: '{name} saved.',
    lifeMetricArchived: '{name} archived. Its values are kept.',
    lifeMetricRestored: '{name} restored.',
    lifeMetricDeleted: '{name} deleted.',
    lifeMetricDeleteTitle: 'Delete {name}?',
    lifeMetricDeleteMessage: 'The metric is deleted for good.',
    lifeMetricDeleteValuesMessage: 'The metric and every value recorded for it are deleted for good. Archive it instead to keep its values.',
    lifeArchivedMetrics: 'Archived metrics',
    lifeArchivedMetricsHelp: 'Their values are kept, out of the grids, until you restore them.',
    lifeSummaryRating: 'Rating {range}',
    lifeValueCount_one: '{count} value recorded',
    lifeValueCount_other: '{count} values recorded',
    lifeValues: 'Values',
    lifeValuesEmpty: 'Add a metric to start recording values.',
    lifeValuesHelp: 'Type a value and move on to save it: a number, or a word from the list under the grid, its start or its number. Leave a cell empty when there is no data (it is not zero), or type n/a when the period does not apply. Type | after a value to mark something that happened then, with a few words if you like (2 | breakup): it shows on the metric’s chart. Use the arrow keys to move between cells.',
    lifeEarlierYear: 'Show {year}',
    lifeYear: 'Year',
    lifeMetric: 'Metric',
    lifeYearlyMetrics: 'Yearly metrics',
    lifeNotApplicableShort: 'n/a',
    lifeValueNotANumber: 'Type a number, n/a when it does not apply, or leave it empty for no data.',
    lifeValueRatingRange: 'Type a whole number from {min} to {max}.',
    lifeValueBetween: 'Type a number from {min} to {max}.',
    lifeValueAtLeast: 'Type {min} or more.',
    lifeValueAtMost: 'Type {max} or less.',
    lifeValueTooPrecise: 'Use at most {count} decimals.',
    lifeValueTooLarge: 'This number is too large.',
    lifeValueSaved: '{cell} saved.',
    lifeValueCleared: '{cell} cleared.',
    lifeValueSaveFailed: 'The value could not be saved. Try again.',
  },
  fr: {
    lifeMetrics: 'Indicateurs',
    lifeMetricsEmpty: 'Aucun indicateur pour l’instant. Ajoutez une note, comme Bonheur de 1 à 5, un nombre, comme Poids en kg, une durée, un oui ou non, un choix, une fréquence, une tendance ou un texte.',
    lifeMetricLimit: 'Ce domaine a {limit} indicateurs, le maximum possible.',
    lifeMetricAddTitle: 'Ajouter un indicateur',
    lifeMetricEditTitle: 'Modifier {name}',
    lifeMetricName: 'Nom',
    lifeMetricNamePlaceholder: 'Bonheur',
    lifeMetricNameRequired: 'Donnez un nom à l’indicateur.',
    lifeMetricType: 'Type',
    lifeMetricTypeRating: 'Note',
    lifeMetricTypeNumber: 'Nombre',
    lifeMetricFrequency: 'Suivi',
    lifeFrequencyMonth: 'Mensuel',
    lifeFrequencyYear: 'Annuel',
    lifeMetricFixedHelp: 'Des valeurs sont saisies : le type, la fréquence et l’unité d’une durée ne changent plus.',
    lifeMetricSubArea: 'Sous-domaine',
    lifeMetricNoSubArea: 'Sans sous-domaine',
    lifeMetricDirection: 'Mieux quand',
    lifeDirectionHigher: 'Plus haut, c’est mieux',
    lifeDirectionLower: 'Plus bas, c’est mieux',
    lifeDirectionNeutral: 'Ni l’un ni l’autre',
    lifeMetricScaleMin: 'Note la plus basse',
    lifeMetricScaleMax: 'Note la plus haute',
    lifeMetricScaleStep: 'Pas (0,5 pour des demis)',
    lifeValueRatingStep: 'Tapez une note de {min} à {max} par pas de {step}.',
    lifeMetricUnit: 'Unité',
    lifeMetricUnitPlaceholder: 'kg, km, heures…',
    lifeMetricMin: 'Minimum autorisé (facultatif)',
    lifeMetricMax: 'Maximum autorisé (facultatif)',
    lifeMetricLabels: 'Libellés (facultatifs)',
    lifeMetricLabelsTooMany: 'Les libellés sont possibles sur les échelles de {count} notes au plus.',
    lifeMetricLabelFor: 'Libellé de {value}',
    lifeMetricHelpText: 'Aide (facultative)',
    lifeMetricHelpTextPlaceholder: 'Ce que veut dire chaque note, comment la mesurer',
    lifeMetricScaleInvalid: 'Utilisez des nombres entiers, le plus bas sous le plus haut, à 100 d’écart au plus.',
    lifeMetricRangeInvalid: 'Utilisez des nombres, le plus bas ne dépassant pas le plus haut.',
    lifeMetricAdd: 'Ajouter l’indicateur',
    lifeMetricAdded: '{name} ajouté.',
    lifeMetricSaved: '{name} enregistré.',
    lifeMetricArchived: '{name} archivé. Ses valeurs sont conservées.',
    lifeMetricRestored: '{name} restauré.',
    lifeMetricDeleted: '{name} supprimé.',
    lifeMetricDeleteTitle: 'Supprimer {name} ?',
    lifeMetricDeleteMessage: 'L’indicateur est supprimé définitivement.',
    lifeMetricDeleteValuesMessage: 'L’indicateur et toutes ses valeurs sont supprimés définitivement. Archivez-le plutôt pour garder ses valeurs.',
    lifeArchivedMetrics: 'Indicateurs archivés',
    lifeArchivedMetricsHelp: 'Leurs valeurs sont conservées, hors des grilles, jusqu’à ce que vous les restauriez.',
    lifeSummaryRating: 'Note {range}',
    lifeValueCount_one: '{count} valeur saisie',
    lifeValueCount_other: '{count} valeurs saisies',
    lifeValues: 'Valeurs',
    lifeValuesEmpty: 'Ajoutez un indicateur pour commencer à saisir des valeurs.',
    lifeValuesHelp: 'Tapez une valeur puis passez à la suivante pour l’enregistrer : un nombre, ou un mot de la liste sous la grille, son début ou son numéro. Laissez une case vide quand il n’y a pas de donnée (ce n’est pas zéro), ou tapez s.o. quand la période ne s’applique pas. Tapez | après une valeur pour marquer ce qui s’est passé alors, avec quelques mots si vous voulez (2 | rupture) : le repère apparaît sur le graphique de la métrique. Les flèches passent d’une case à l’autre.',
    lifeEarlierYear: 'Afficher {year}',
    lifeYear: 'Année',
    lifeMetric: 'Indicateur',
    lifeYearlyMetrics: 'Indicateurs annuels',
    lifeNotApplicableShort: 's.o.',
    lifeValueNotANumber: 'Tapez un nombre, s.o. quand ce n’est pas applicable, ou laissez vide s’il n’y a pas de donnée.',
    lifeValueRatingRange: 'Tapez un nombre entier de {min} à {max}.',
    lifeValueBetween: 'Tapez un nombre de {min} à {max}.',
    lifeValueAtLeast: 'Tapez {min} ou plus.',
    lifeValueAtMost: 'Tapez {max} ou moins.',
    lifeValueTooPrecise: 'Utilisez {count} décimales au plus.',
    lifeValueTooLarge: 'Ce nombre est trop grand.',
    lifeValueSaved: '{cell} enregistré.',
    lifeValueCleared: '{cell} vidé.',
    lifeValueSaveFailed: 'La valeur n’a pas pu être enregistrée. Réessayez.',
  },
  es: {
    lifeMetrics: 'Indicadores',
    lifeMetricsEmpty: 'Aún no hay indicadores. Añade una puntuación, como Felicidad del 1 al 5, un número, como Peso en kg, una duración, un sí o no, una opción, una frecuencia, una tendencia o un texto.',
    lifeMetricLimit: 'Este ámbito tiene {limit} indicadores, el máximo posible.',
    lifeMetricAddTitle: 'Añadir un indicador',
    lifeMetricEditTitle: 'Editar {name}',
    lifeMetricName: 'Nombre',
    lifeMetricNamePlaceholder: 'Felicidad',
    lifeMetricNameRequired: 'Ponle un nombre al indicador.',
    lifeMetricType: 'Tipo',
    lifeMetricTypeRating: 'Puntuación',
    lifeMetricTypeNumber: 'Número',
    lifeMetricFrequency: 'Frecuencia',
    lifeFrequencyMonth: 'Mensual',
    lifeFrequencyYear: 'Anual',
    lifeMetricFixedHelp: 'Ya hay valores registrados, así que el tipo, la frecuencia y la unidad de una duración ya no cambian.',
    lifeMetricSubArea: 'Subámbito',
    lifeMetricNoSubArea: 'Sin subámbito',
    lifeMetricDirection: 'Mejor cuando',
    lifeDirectionHigher: 'Más alto es mejor',
    lifeDirectionLower: 'Más bajo es mejor',
    lifeDirectionNeutral: 'Ninguno es mejor',
    lifeMetricScaleMin: 'Puntuación más baja',
    lifeMetricScaleMax: 'Puntuación más alta',
    lifeMetricScaleStep: 'Paso (0,5 para medios)',
    lifeValueRatingStep: 'Escribe una puntuación de {min} a {max} en pasos de {step}.',
    lifeMetricUnit: 'Unidad',
    lifeMetricUnitPlaceholder: 'kg, km, horas…',
    lifeMetricMin: 'Mínimo permitido (opcional)',
    lifeMetricMax: 'Máximo permitido (opcional)',
    lifeMetricLabels: 'Etiquetas (opcionales)',
    lifeMetricLabelsTooMany: 'Las etiquetas se pueden poner en escalas de hasta {count} puntuaciones.',
    lifeMetricLabelFor: 'Etiqueta de {value}',
    lifeMetricHelpText: 'Ayuda (opcional)',
    lifeMetricHelpTextPlaceholder: 'Qué significa cada puntuación, cómo medirla',
    lifeMetricScaleInvalid: 'Usa números enteros, el más bajo por debajo del más alto, con 100 de diferencia como máximo.',
    lifeMetricRangeInvalid: 'Usa números, sin que el más bajo supere al más alto.',
    lifeMetricAdd: 'Añadir indicador',
    lifeMetricAdded: '{name} añadido.',
    lifeMetricSaved: '{name} guardado.',
    lifeMetricArchived: '{name} archivado. Sus valores se conservan.',
    lifeMetricRestored: '{name} restaurado.',
    lifeMetricDeleted: '{name} eliminado.',
    lifeMetricDeleteTitle: '¿Eliminar {name}?',
    lifeMetricDeleteMessage: 'El indicador se elimina para siempre.',
    lifeMetricDeleteValuesMessage: 'El indicador y todos sus valores se eliminan para siempre. Archívalo para conservar sus valores.',
    lifeArchivedMetrics: 'Indicadores archivados',
    lifeArchivedMetricsHelp: 'Sus valores se conservan, fuera de las cuadrículas, hasta que los restaures.',
    lifeSummaryRating: 'Puntuación {range}',
    lifeValueCount_one: '{count} valor registrado',
    lifeValueCount_other: '{count} valores registrados',
    lifeValues: 'Valores',
    lifeValuesEmpty: 'Añade un indicador para empezar a registrar valores.',
    lifeValuesHelp: 'Escribe un valor y pasa a otra celda para guardarlo: un número, o una palabra de la lista bajo la cuadrícula, su comienzo o su número. Deja una celda vacía cuando no haya datos (no es cero), o escribe n/a cuando el periodo no aplique. Escribe | después de un valor para marcar lo que pasó entonces, con unas palabras si quieres (2 | ruptura): la marca aparece en el gráfico de la métrica. Las flechas mueven de una celda a otra.',
    lifeEarlierYear: 'Mostrar {year}',
    lifeYear: 'Año',
    lifeMetric: 'Indicador',
    lifeYearlyMetrics: 'Indicadores anuales',
    lifeNotApplicableShort: 'n/a',
    lifeValueNotANumber: 'Escribe un número, n/a cuando no aplique, o déjalo vacío si no hay datos.',
    lifeValueRatingRange: 'Escribe un número entero del {min} al {max}.',
    lifeValueBetween: 'Escribe un número del {min} al {max}.',
    lifeValueAtLeast: 'Escribe {min} o más.',
    lifeValueAtMost: 'Escribe {max} o menos.',
    lifeValueTooPrecise: 'Usa {count} decimales como máximo.',
    lifeValueTooLarge: 'Este número es demasiado grande.',
    lifeValueSaved: '{cell} guardado.',
    lifeValueCleared: '{cell} vaciado.',
    lifeValueSaveFailed: 'No se pudo guardar el valor. Inténtalo de nuevo.',
  },
};
