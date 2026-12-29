import { toDelimited } from '../../utils/delimitedText';
import type { Language } from '../../utils/translations';

/**
 * Starter CSV templates for `/life/import` (ADR 0029 › Bringing history in): ready-made spreadsheets for finances,
 * subscriptions, health and mood tracking, localized in English, French and Spanish with metric names matching the
 * built-in setup templates so `/life/import` detects their layout and matches their columns automatically.
 */
export type LifeImportTemplateKey = 'finances' | 'subscriptions' | 'health' | 'mood';

export const LIFE_IMPORT_TEMPLATE_KEYS: readonly LifeImportTemplateKey[] = ['finances', 'subscriptions', 'health', 'mood'];

const MONTHS: Record<Language, readonly string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  fr: ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'],
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
};

const ROWS: Record<LifeImportTemplateKey, Record<Language, readonly (readonly string[])[]>> = {
  finances: {
    en: [
      ['Month', 'Income', 'Expenses', 'Savings', 'Home', 'Food', 'Utilities', 'Subscriptions'],
      ['2026-01', '3200', '2100', '1100', '950', '420', '140', '65'],
      ['2026-02', '3200', '1980', '1220', '950', '390', '135', '65'],
    ],
    fr: [
      ['Mois', 'Revenus', 'Dépenses', 'Épargne', 'Logement', 'Alimentation', 'Charges', 'Abonnements'],
      ['2026-01', '3200', '2100', '1100', '950', '420', '140', '65'],
      ['2026-02', '3200', '1980', '1220', '950', '390', '135', '65'],
    ],
    es: [
      ['Mes', 'Ingresos', 'Gastos', 'Ahorro', 'Vivienda', 'Comida', 'Suministros', 'Suscripciones'],
      ['2026-01', '3200', '2100', '1100', '950', '420', '140', '65'],
      ['2026-02', '3200', '1980', '1220', '950', '390', '135', '65'],
    ],
  },
  subscriptions: {
    en: [
      ['Month', 'Subscriptions', 'Utilities', 'Other expenses'],
      ['2026-01', '65', '140', '120'],
      ['2026-02', '65', '135', '95'],
    ],
    fr: [
      ['Mois', 'Abonnements', 'Charges', 'Autres dépenses'],
      ['2026-01', '65', '140', '120'],
      ['2026-02', '65', '135', '95'],
    ],
    es: [
      ['Mes', 'Suscripciones', 'Suministros', 'Otros gastos'],
      ['2026-01', '65', '140', '120'],
      ['2026-02', '65', '135', '95'],
    ],
  },
  health: {
    en: [
      ['Year', 'Overall', 'Sleep', 'Energy', 'Acute stress', 'Time ill', 'Alcohol'],
      ['2025', '4', '4', '3', '2', '5', '1'],
      ['2026', '4', '4', '4', '2', '3', '1'],
    ],
    fr: [
      ['Année', 'Dans l’ensemble', 'Sommeil', 'Énergie', 'Stress aigu', 'Temps malade', 'Alcool'],
      ['2025', '4', '4', '3', '2', '5', '1'],
      ['2026', '4', '4', '4', '2', '3', '1'],
    ],
    es: [
      ['Año', 'En general', 'Sueño', 'Energía', 'Estrés agudo', 'Tiempo enfermo', 'Alcohol'],
      ['2025', '4', '4', '3', '2', '5', '1'],
      ['2026', '4', '4', '4', '2', '3', '1'],
    ],
  },
  mood: {
    en: [
      ['Happiness'],
      ['Year', ...MONTHS.en],
      ['2025', '3', '4', '4', '3', '4', '5', '4', '4', '3', '4', '4', '5'],
      ['2026', '4', '4', '5', '', '', '', '', '', '', '', '', ''],
    ],
    fr: [
      ['Bonheur'],
      ['Année', ...MONTHS.fr],
      ['2025', '3', '4', '4', '3', '4', '5', '4', '4', '3', '4', '4', '5'],
      ['2026', '4', '4', '5', '', '', '', '', '', '', '', '', ''],
    ],
    es: [
      ['Felicidad'],
      ['Año', ...MONTHS.es],
      ['2025', '3', '4', '4', '3', '4', '5', '4', '4', '3', '4', '4', '5'],
      ['2026', '4', '4', '5', '', '', '', '', '', '', '', '', ''],
    ],
  },
};

/** CSV text of a starter spreadsheet template in the chosen language. */
export function lifeImportTemplateCsv(key: LifeImportTemplateKey, language: Language): string {
  return toDelimited(ROWS[key][language], ',');
}

/** Filename for a downloaded starter CSV template. */
export function lifeImportTemplateFilename(key: LifeImportTemplateKey): string {
  return `thoughty-import-${key}.csv`;
}
