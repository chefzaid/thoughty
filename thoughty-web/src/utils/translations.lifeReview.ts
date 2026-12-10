import type { Language } from './translations';

/** Life tracking in the year in review (ADR 0029 › Area scores and dashboards): the year's scores and what was done. */
export type LifeReviewTranslationKey =
  | 'lifeReviewTitle'
  | 'lifeReviewScore'
  | 'lifeReviewLifeScore'
  | 'lifeReviewMonths'
  | 'lifeReviewDone'
  | 'lifeReviewLogCount_one'
  | 'lifeReviewLogCount_other'
  | 'lifeReviewEmpty';

export const lifeReviewTranslations: Record<Language, Record<LifeReviewTranslationKey, string>> = {
  en: {
    lifeReviewTitle: 'Life tracking in {year}',
    lifeReviewScore: '{score} out of 10',
    lifeReviewLifeScore: 'Your life score: {score}',
    lifeReviewMonths: 'Your best month was {best} ({bestScore}), your hardest {worst} ({worstScore}).',
    lifeReviewDone: 'Done this year',
    lifeReviewLogCount_one: '{count} in {log}',
    lifeReviewLogCount_other: '{count} in {log}',
    lifeReviewEmpty: 'Nothing was tracked in {year}.',
  },
  fr: {
    lifeReviewTitle: 'Le suivi de vie en {year}',
    lifeReviewScore: '{score} sur 10',
    lifeReviewLifeScore: 'Votre score de vie : {score}',
    lifeReviewMonths: 'Votre meilleur mois a été {best} ({bestScore}), le plus difficile {worst} ({worstScore}).',
    lifeReviewDone: 'Fait cette année',
    lifeReviewLogCount_one: '{count} dans {log}',
    lifeReviewLogCount_other: '{count} dans {log}',
    lifeReviewEmpty: 'Rien n’a été suivi en {year}.',
  },
  es: {
    lifeReviewTitle: 'El seguimiento vital en {year}',
    lifeReviewScore: '{score} de 10',
    lifeReviewLifeScore: 'Tu puntuación vital: {score}',
    lifeReviewMonths: 'Tu mejor mes fue {best} ({bestScore}) y el más difícil, {worst} ({worstScore}).',
    lifeReviewDone: 'Hecho este año',
    lifeReviewLogCount_one: '{count} en {log}',
    lifeReviewLogCount_other: '{count} en {log}',
    lifeReviewEmpty: 'No se siguió nada en {year}.',
  },
};
