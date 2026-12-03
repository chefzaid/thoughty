import { describe, expect, it } from 'vitest';

import en from './en/index';
import es from './es/index';
import fr from './fr/index';
import { buildHelpSearchIndex, normalizeForSearch, searchHelp } from './search';

const ids = (articles: readonly { id: string }[]) => articles.map((article) => article.id);

describe('help search', () => {
  const english = buildHelpSearchIndex(en.articles);
  const french = buildHelpSearchIndex(fr.articles);
  const spanish = buildHelpSearchIndex(es.articles);

  it('ignores case, accents and the marks of bold labels and code', () => {
    expect(normalizeForSearch('**Tâches** `Ctrl+N` Élan')).toBe('  taches    ctrl+n  elan');
  });

  it('finds articles by their title first, then their summary and text', () => {
    const results = ids(searchHelp(english, 'recycle bin'));
    expect(results[0]).toBe('recycle-bin');
    expect(results).toContain('the-menu');
    expect(ids(searchHelp(english, 'MICROPHONE'))).toEqual(['dictation', 'simple-memoir']);
  });

  it('needs every word of the query', () => {
    expect(ids(searchHelp(english, 'focus sprint'))).toEqual(['focus-mode']);
    expect(searchHelp(english, 'focus zebra')).toEqual([]);
  });

  it('finds nothing for a query of no words, or one no article holds', () => {
    expect(searchHelp(english, '   ')).toEqual([]);
    expect(searchHelp(english, '?!')).toEqual([]);
    expect(searchHelp(english, 'spaceship')).toEqual([]);
  });

  it('searches the French articles with or without accents', () => {
    expect(ids(searchHelp(french, 'corbeille'))[0]).toBe('recycle-bin');
    expect(ids(searchHelp(french, 'dictee'))[0]).toBe('dictation');
    expect(ids(searchHelp(french, 'DICTÉE'))[0]).toBe('dictation');
    expect(ids(searchHelp(french, 'element introuvable'))).toEqual(['error-messages']);
    expect(ids(searchHelp(french, 'dictée girafe'))).toEqual([]);
  });

  it('searches the Spanish articles with or without accents, by the forms of a word', () => {
    expect(ids(searchHelp(spanish, 'papelera'))[0]).toBe('recycle-bin');
    expect(ids(searchHelp(spanish, 'dictado'))[0]).toBe('dictation');
    expect(ids(searchHelp(spanish, 'DICTADO'))[0]).toBe('dictation');
    expect(ids(searchHelp(spanish, 'contrasena'))).toContain('change-password');
    expect(ids(searchHelp(spanish, 'cápsula'))).toContain('time-capsules');
    expect(ids(searchHelp(spanish, 'capsulas del tiempo'))).toContain('time-capsules');
    expect(ids(searchHelp(spanish, 'dictado jirafa'))).toEqual([]);
  });

  it('finds the article that explains an error message pasted whole', () => {
    expect(ids(searchHelp(english, '“Invalid email or password.”'))).toContain('cant-sign-in');
    expect(ids(searchHelp(english, 'OpenRouter rejected this API key.'))).toContain('ai-not-available');
    expect(ids(searchHelp(french, 'Le fichier à importer est vide.'))).toContain('import-problems');
    expect(ids(searchHelp(spanish, 'El archivo que quieres importar está vacío.'))).toContain('import-problems');
    expect(ids(searchHelp(spanish, '«Correo o contraseña incorrectos.»'))).toContain('cant-sign-in');
  });
  it('finds the articles on the journal’s tools, AI readings and the profile by their obvious words', () => {
    const first = (index: typeof english, query: string) => ids(searchHelp(index, query))[0];
    expect(first(english, 'template')).toBe('templates');
    expect(first(english, 'prompt card')).toBe('templates');
    expect(first(english, 'quick capture')).toBe('quick-capture');
    expect(first(english, 'tasks')).toBe('open-tasks');
    expect(first(english, 'archive')).toBe('entry-actions');
    expect(first(english, 'bulk')).toBe('select-entries');
    expect(first(english, 'backlinks')).toBe('link-entries');
    expect(first(english, 'location')).toBe('places');
    expect(first(english, 'tone')).toBe('ai-readings');
    expect(first(english, 'duplicates')).toBe('find-duplicates');
    expect(first(english, 'profile picture')).toBe('your-profile');
    expect(first(english, 'line spacing')).toBe('reading-comfort');
    expect(first(english, 'danger zone')).toBe('recycle-bin');
    expect(first(french, 'modele')).toBe('templates');
    expect(first(french, 'capture rapide')).toBe('quick-capture');
    expect(first(french, 'taches')).toBe('open-tasks');
    expect(first(french, 'epingler')).toBe('entry-actions');
    expect(first(french, 'retroliens')).toBe('link-entries');
    expect(first(french, 'lieu')).toBe('places');
    expect(first(french, 'doublons')).toBe('find-duplicates');
    expect(first(french, 'photo de profil')).toBe('your-profile');
    expect(first(french, 'interligne')).toBe('reading-comfort');
    expect(first(french, 'zone de danger')).toBe('recycle-bin');
    expect(first(spanish, 'plantilla')).toBe('templates');
    expect(first(spanish, 'captura rapida')).toBe('quick-capture');
    expect(first(spanish, 'tareas')).toBe('open-tasks');
    expect(first(spanish, 'enlazar entradas')).toBe('link-entries');
    expect(first(spanish, 'lugar')).toBe('places');
    expect(first(spanish, 'duplicados')).toBe('find-duplicates');
    expect(first(spanish, 'foto de perfil')).toBe('your-profile');
    expect(first(spanish, 'interlineado')).toBe('reading-comfort');
    expect(first(spanish, 'zona de peligro')).toBe('recycle-bin');
  });
});
