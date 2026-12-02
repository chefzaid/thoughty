import { LANGUAGES, type Language } from './translations';

/** Very common words that set English, French and Spanish text apart (short, unambiguous across the three). */
const LANGUAGE_MARKERS: Readonly<Record<Language, ReadonlySet<string>>> = {
  en: new Set([
    'the', 'and', 'is', 'are', 'was', 'were', 'of', 'to', 'in', 'it', 'that', 'this', 'with', 'for',
    'my', 'i', 'you', 'we', 'they', 'have', 'has', 'had', 'not', 'but', 'what', 'about', 'today',
    'be', 'been', 'from', 'at', 'so', 'just', 'our', 'your', 'will', 'would',
  ]),
  fr: new Set([
    'le', 'la', 'les', 'et', 'est', 'des', 'du', 'un', 'une', 'je', 'tu', 'il', 'elle', 'nous',
    'vous', 'ils', 'elles', 'que', 'qui', 'pour', 'dans', 'avec', 'sur', 'pas', 'mais', 'ce',
    'cette', 'mon', 'ma', 'mes', 'au', 'aux', 'été', 'suis', 'très', 'aujourd', 'avoir', 'être',
  ]),
  es: new Set([
    'el', 'los', 'las', 'y', 'es', 'del', 'una', 'unos', 'unas', 'yo', 'ella', 'nosotros', 'ellos',
    'con', 'por', 'para', 'pero', 'muy', 'hoy', 'mi', 'mis', 'fue', 'estoy', 'está', 'estaba', 'hay',
    'cuando', 'como', 'también', 'porque', 'nos', 'lo', 'se', 'al', 'sido', 'tengo', 'hemos',
  ]),
};

/** Letters only one of the languages writes, each worth half a marker word. */
const LANGUAGE_LETTERS: Readonly<Partial<Record<Language, RegExp>>> = {
  fr: /[àâçèêëîïôûùÿœæ]/gi,
  es: /[ñáíóú¿¡]/gi,
};
const MIN_MARKERS = 2;

/**
 * Guesses whether a text is English, French or Spanish from its most common words and the accents only one
 * of them writes. Returns null when the text gives too little signal, or two languages score the same, so the
 * caller keeps its default.
 */
export function detectSpeechLanguage(text: string): Language | null {
  const words = text.toLowerCase().match(/[\p{L}]+/gu) ?? [];
  const scores = LANGUAGES.map((language) => {
    const pattern = LANGUAGE_LETTERS[language];
    const letters = pattern ? (text.match(pattern)?.length ?? 0) / 2 : 0;
    return { language, score: letters + words.filter((word) => LANGUAGE_MARKERS[language].has(word)).length };
  }).sort((a, b) => b.score - a.score);

  const [best, second] = scores;
  if (!best || best.score < MIN_MARKERS || best.score === second?.score) return null;
  return best.language;
}
