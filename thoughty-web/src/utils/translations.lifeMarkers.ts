import type { Language } from './translations';

/**
 * Life tracking slice 14b (ADR 0029 › Markers typed in a cell): a marker typed after `|` beside a period's value
 * (`2 | breakup`), drawn on its metric's chart.
 */
export type LifeMarkersTranslationKey =
  | 'lifeValueMarkerAlone'
  | 'lifeValueMarkerTooLong'
  | 'lifeMarkerUnnamed'
  | 'lifeChartMarkers'
  | 'lifeValueCoverageAlone'
  | 'lifeValueCoverageRange'
  | 'lifeValueCoverageNotApplicable'
  | 'lifeCellPartialHint';

export const lifeMarkersTranslations: Record<Language, Record<LifeMarkersTranslationKey, string>> = {
  en: {
    lifeValueMarkerAlone: 'A marker goes beside a value: type the value before |.',
    lifeValueMarkerTooLong: 'Use at most {count} characters after |.',
    lifeMarkerUnnamed: 'Marker',
    lifeChartMarkers: 'Markers: {list}.',
    lifeValueCoverageAlone: 'A partial period goes beside a value: type the value before @.',
    lifeValueCoverageRange: 'Type a share of the period from 1% to 100% after @.',
    lifeValueCoverageNotApplicable: 'A period marked not applicable has no partial share.',
    lifeCellPartialHint: 'Partial period ({percent}% covered)',
  },
  fr: {
    lifeValueMarkerAlone: 'Un repère accompagne une valeur : tapez la valeur avant |.',
    lifeValueMarkerTooLong: 'Utilisez au plus {count} caractères après |.',
    lifeMarkerUnnamed: 'Repère',
    lifeChartMarkers: 'Repères : {list}.',
    lifeValueCoverageAlone: 'Une période partielle accompagne une valeur : tapez la valeur avant @.',
    lifeValueCoverageRange: 'Tapez une part de la période de 1 % à 100 % après @.',
    lifeValueCoverageNotApplicable: 'Une période sans objet n’a pas de part partielle.',
    lifeCellPartialHint: 'Période partielle ({percent} % couverts)',
  },
  es: {
    lifeValueMarkerAlone: 'Una marca acompaña a un valor: escribe el valor antes de |.',
    lifeValueMarkerTooLong: 'Usa como máximo {count} caracteres después de |.',
    lifeMarkerUnnamed: 'Marca',
    lifeChartMarkers: 'Marcas: {list}.',
    lifeValueCoverageAlone: 'Un periodo parcial acompaña a un valor: escribe el valor antes de @.',
    lifeValueCoverageRange: 'Escribe una parte del periodo del 1 % al 100 % después de @.',
    lifeValueCoverageNotApplicable: 'Un periodo marcado como no aplica no tiene parte parcial.',
    lifeCellPartialHint: 'Periodo parcial ({percent} % cubierto)',
  },
};
