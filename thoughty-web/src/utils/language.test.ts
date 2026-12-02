import { describe, expect, it } from 'vitest';

import { resolveLanguage, translationLanguage } from './language';
import { getTranslation } from './translations';

describe('resolveLanguage', () => {
  it('keeps French and Spanish and falls back to English for anything else', () => {
    expect(resolveLanguage('fr')).toBe('fr');
    expect(resolveLanguage('es')).toBe('es');
    expect(resolveLanguage('ES')).toBe('en');
    expect(resolveLanguage('en')).toBe('en');
    expect(resolveLanguage('de')).toBe('en');
    expect(resolveLanguage(undefined)).toBe('en');
  });
});

describe('translationLanguage', () => {
  it('reads the language a translation function writes in, English for one that only echoes keys', () => {
    expect(translationLanguage((key) => getTranslation('fr', key))).toBe('fr');
    expect(translationLanguage((key) => getTranslation('es', key))).toBe('es');
    expect(translationLanguage((key) => getTranslation('en', key))).toBe('en');
    expect(translationLanguage((key) => key)).toBe('en');
  });
});
