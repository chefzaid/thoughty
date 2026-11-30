import { describe, expect, it } from 'vitest';

import en from './en/index';
import fr from './fr/index';
import { buildHelpSearchIndex, normalizeForSearch, searchHelp } from './search';

const ids = (articles: readonly { id: string }[]) => articles.map((article) => article.id);

describe('help search', () => {
  const english = buildHelpSearchIndex(en.articles);
  const french = buildHelpSearchIndex(fr.articles);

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
    expect(ids(searchHelp(french, 'élément introuvable'))).toEqual([]);
  });
});
