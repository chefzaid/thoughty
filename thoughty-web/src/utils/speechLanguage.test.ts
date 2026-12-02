import { describe, expect, it } from 'vitest';

import { detectSpeechLanguage } from './speechLanguage';

describe('detectSpeechLanguage', () => {
  it('recognises English text', () => {
    expect(detectSpeechLanguage('Today I walked to the river and it was calm.')).toBe('en');
  });

  it('recognises French text, accents included', () => {
    expect(detectSpeechLanguage("Aujourd'hui je suis allé à la rivière avec mes amis.")).toBe('fr');
    expect(detectSpeechLanguage('Très été réussi')).toBe('fr');
  });

  it('recognises Spanish text, its own accents included', () => {
    expect(detectSpeechLanguage('Hoy fui al río con mis amigos y fue muy bonito.')).toBe('es');
    expect(detectSpeechLanguage('¿Cómo está? Mañana')).toBe('es');
  });

  it('gives no answer when the text has too little signal', () => {
    expect(detectSpeechLanguage('')).toBeNull();
    expect(detectSpeechLanguage('Paris 2026')).toBeNull();
    expect(detectSpeechLanguage('the')).toBeNull();
  });

  it('gives no answer when two languages score the same', () => {
    expect(detectSpeechLanguage('the and le et')).toBeNull();
    expect(detectSpeechLanguage('le et el y')).toBeNull();
  });
});
