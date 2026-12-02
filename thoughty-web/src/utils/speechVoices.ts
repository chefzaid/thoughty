import { resolveLanguage } from './language';
import type { Language } from './translations';

/** The speech locale of each interface language, for the browser's recognition and voices. */
const SPEECH_LOCALES: Record<Language, string> = { en: 'en-US', fr: 'fr-FR', es: 'es-ES' };

export function getSpeechLang(language: string): string {
  return SPEECH_LOCALES[resolveLanguage(language)];
}

function getLanguagePrefix(language: string): string {
  return resolveLanguage(language);
}

export function getSpeechVoicesForLanguage(
  voices: SpeechSynthesisVoice[],
  language: string,
): SpeechSynthesisVoice[] {
  const languagePrefix = getLanguagePrefix(language);

  return [...voices]
    .filter((voice) => voice.lang.toLowerCase().startsWith(languagePrefix))
    .sort((left, right) => {
      if (left.default !== right.default) {
        return left.default ? -1 : 1;
      }

      return left.name.localeCompare(right.name);
    });
}

export function getPreferredSpeechVoice(
  voices: SpeechSynthesisVoice[],
  language: string,
  preferredVoiceUri?: string,
): SpeechSynthesisVoice | null {
  if (preferredVoiceUri) {
    const preferredVoice = voices.find((voice) => voice.voiceURI === preferredVoiceUri);
    if (preferredVoice) {
      return preferredVoice;
    }
  }

  const matchingVoices = getSpeechVoicesForLanguage(voices, language);
  return matchingVoices[0] ?? null;
}