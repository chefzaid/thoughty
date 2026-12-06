import type { Language } from './translations';

/**
 * Life tracking slice 14b (ADR 0029 › Markers typed in a cell): a marker typed after `|` beside a period's value
 * (`2 | breakup`), drawn on its metric's chart.
 */
export type LifeMarkersTranslationKey =
  | 'lifeValueMarkerAlone'
  | 'lifeValueMarkerTooLong'
  | 'lifeMarkerUnnamed'
  | 'lifeChartMarkers';

export const lifeMarkersTranslations: Record<Language, Record<LifeMarkersTranslationKey, string>> = {
  en: {
    lifeValueMarkerAlone: 'A marker goes beside a value: type the value before |.',
    lifeValueMarkerTooLong: 'Use at most {count} characters after |.',
    lifeMarkerUnnamed: 'Marker',
    lifeChartMarkers: 'Markers: {list}.',
  },
  fr: {
    lifeValueMarkerAlone: 'Un repère accompagne une valeur : tapez la valeur avant |.',
    lifeValueMarkerTooLong: 'Utilisez au plus {count} caractères après |.',
    lifeMarkerUnnamed: 'Repère',
    lifeChartMarkers: 'Repères : {list}.',
  },
  es: {
    lifeValueMarkerAlone: 'Una marca acompaña a un valor: escribe el valor antes de |.',
    lifeValueMarkerTooLong: 'Usa como máximo {count} caracteres después de |.',
    lifeMarkerUnnamed: 'Marca',
    lifeChartMarkers: 'Marcas: {list}.',
  },
};
