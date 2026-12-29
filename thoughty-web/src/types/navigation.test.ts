import { describe, expect, it } from 'vitest';

import {
  getChosenLanguagePath,
  getChosenPageLanguage,
  getLocalizedPagePath,
  getLocalizedPublicPage,
  getPublicPageAlternates,
  getPublicPathForView,
  getPublicViewForPath,
  getPathForView,
  getViewForPath,
  getLifeAreaPath,
  getLifeCheckInPath,
  getLifeDashboardPath,
  getLifeGoalsPath,
  getLifeScoresPath,
  getLifeCorrelationsPath,
  getLifeImportPath,
  getLifeSetupPath,
  withoutPageLanguageParam,
} from './navigation';

describe('localized public paths', () => {
  it('puts the French public pages under /fr, the Spanish ones under /es, and leaves the others at their only address', () => {
    expect(getPublicPathForView('about')).toBe('/about');
    expect(getPublicPathForView('about', 'fr')).toBe('/fr/about');
    expect(getPublicPathForView('about', 'es')).toBe('/es/about');
    expect(getPublicPathForView('intro', 'es')).toBe('/es/');
    expect(getPublicPathForView('login', 'es')).toBe('/login');
    expect(getPublicPathForView('intro', 'fr')).toBe('/fr/');
    expect(getPublicPathForView('memoirQuestions', 'fr')).toBe('/fr/memoir-questions');
    expect(getPublicPathForView('login', 'fr')).toBe('/login');
    expect(getPublicPathForView('resetPassword', 'fr')).toBe('/reset-password');
  });

  it('reads the page and the language from a path', () => {
    expect(getLocalizedPublicPage('/')).toEqual({ view: 'intro', language: 'en' });
    expect(getLocalizedPublicPage('/fr')).toEqual({ view: 'intro', language: 'fr' });
    expect(getLocalizedPublicPage('/fr/')).toEqual({ view: 'intro', language: 'fr' });
    expect(getLocalizedPublicPage('/fr/journal-templates/')).toEqual({ view: 'journalTemplates', language: 'fr' });
    expect(getLocalizedPublicPage('/compare/day-one')).toEqual({ view: 'compareDayOne', language: 'en' });
    expect(getLocalizedPublicPage('/fr/compare/storyworth')).toEqual({ view: 'compareStoryworth', language: 'fr' });
    expect(getLocalizedPublicPage('/es/compare/rosebud')).toEqual({ view: 'compareRosebud', language: 'es' });
    expect(getLocalizedPublicPage('/feedback')).toEqual({ view: 'feedback', language: 'en' });
    expect(getLocalizedPublicPage('/es/privacy')).toEqual({ view: 'privacy', language: 'es' });
    expect(getLocalizedPublicPage('/es')).toEqual({ view: 'intro', language: 'es' });
    for (const path of ['/login', '/fr/login', '/fr/fr/about', '/french', '/journal', '/fr/journal']) {
      expect(getLocalizedPublicPage(path)).toBeNull();
    }
  });

  it('opens the same public view at either address, and no view at a French address of another page', () => {
    expect(getPublicViewForPath('/fr/privacy')).toBe('privacy');
    expect(getPublicViewForPath('/privacy')).toBe('privacy');
    expect(getPublicViewForPath('/login')).toBe('login');
    expect(getPublicViewForPath('/fr/login')).toBeNull();
  });

  it('lists a page’s address in each language, the English one for any other', () => {
    expect(getPublicPageAlternates('terms')).toEqual([
      { hreflang: 'en', path: '/terms' },
      { hreflang: 'fr', path: '/fr/terms' },
      { hreflang: 'es', path: '/es/terms' },
      { hreflang: 'x-default', path: '/terms' },
    ]);
  });

  it('reads the pages below the help center, in each language, with their path below it', () => {
    expect(getLocalizedPublicPage('/help')).toEqual({ view: 'help', language: 'en' });
    expect(getLocalizedPublicPage('/help/writing/composer/')).toEqual({ view: 'help', language: 'en', subpath: '/writing/composer' });
    expect(getLocalizedPublicPage('/fr/help/writing')).toEqual({ view: 'help', language: 'fr', subpath: '/writing' });
    expect(getLocalizedPublicPage('/es/help/writing/composer')).toEqual({ view: 'help', language: 'es', subpath: '/writing/composer' });
    expect(getPublicViewForPath('/fr/help/getting-started/first-entry')).toBe('help');
    expect(getPublicViewForPath('/es/help')).toBe('help');
    for (const path of ['/helpful', '/about/team', '/fr/about/team', '/fr/helpful']) {
      expect(getLocalizedPublicPage(path)).toBeNull();
    }
    expect(getLocalizedPagePath({ view: 'help', subpath: '/writing' }, 'fr')).toBe('/fr/help/writing');
    expect(getLocalizedPagePath({ view: 'help', subpath: '/writing' }, 'es')).toBe('/es/help/writing');
    expect(getLocalizedPagePath({ view: 'about' }, 'en')).toBe('/about');
    expect(getPublicPageAlternates('help', '/writing/markdown')).toEqual([
      { hreflang: 'en', path: '/help/writing/markdown' },
      { hreflang: 'fr', path: '/fr/help/writing/markdown' },
      { hreflang: 'es', path: '/es/help/writing/markdown' },
      { hreflang: 'x-default', path: '/help/writing/markdown' },
    ]);
  });
});

describe('a language the reader asks a page in', () => {
  it('reads a click on a language switch first, then the address’s lang parameter, and nothing else', () => {
    expect(getChosenPageLanguage('?lang=en', { pageLanguage: 'es' })).toBe('es');
    expect(getChosenPageLanguage('?q=x&lang=fr', null)).toBe('fr');
    expect(getChosenPageLanguage('?lang=en', { pageLanguage: 'de' })).toBe('en');
    expect(getChosenPageLanguage('?lang=de', { other: true })).toBeNull();
    expect(getChosenPageLanguage('', 'es')).toBeNull();
    expect(getChosenPageLanguage('?lang=EN', undefined)).toBeNull();
  });

  it('names English in the address a language link opens, being every language’s, and no other', () => {
    expect(getChosenLanguagePath({ view: 'help', subpath: '/writing/composer' }, 'en')).toBe('/help/writing/composer?lang=en');
    expect(getChosenLanguagePath({ view: 'help', subpath: '/writing/composer' }, 'fr')).toBe('/fr/help/writing/composer');
    expect(getChosenLanguagePath({ view: 'intro' }, 'es')).toBe('/es/');
  });

  it('leaves the lang parameter out of the query of a page opened in another language', () => {
    expect(withoutPageLanguageParam('?q=diary&lang=en')).toBe('?q=diary');
    expect(withoutPageLanguageParam('?lang=en')).toBe('');
    expect(withoutPageLanguageParam('')).toBe('');
  });
});

describe('signed-in paths', () => {
  it('puts the Admin area under /admin and still opens the moderation page at its old address', () => {
    expect(getPathForView('moderation')).toBe('/admin/moderation');
    expect(getViewForPath('/admin/ai-models')).toBe('adminAiModels');
    expect(getViewForPath('/admin/ai-access/')).toBe('adminAiAccess');
    expect(getViewForPath('/admin/settings')).toBe('adminSettings');
    expect(getViewForPath('/moderation')).toBe('moderation');
    expect(getViewForPath('/moderation/')).toBe('moderation');
    expect(getViewForPath('/admin')).toBeNull();
    expect(getViewForPath('/constructor')).toBeNull();
  });

  it('opens Life tracking at /life and each of its areas below it', () => {
    expect(getPathForView('life')).toBe('/life');
    expect(getLifeAreaPath(12)).toBe('/life/12');
    expect(getViewForPath('/life')).toBe('life');
    expect(getViewForPath('/life/12')).toBe('life');
    expect(getViewForPath('/life/12/')).toBe('life');
    expect(getViewForPath('/life/0')).toBeNull();
    expect(getViewForPath('/life/health')).toBeNull();
    expect(getLifeSetupPath()).toBe('/life/setup');
    expect(getViewForPath('/life/setup')).toBe('life');
    expect(getViewForPath('/life/setup/2')).toBeNull();
    expect(getLifeCheckInPath()).toBe('/life/check-in');
    expect(getViewForPath('/life/check-in')).toBe('life');
    expect(getViewForPath('/life/check-in/2')).toBeNull();
    expect(getLifeImportPath()).toBe('/life/import');
    expect(getViewForPath('/life/import')).toBe('life');
    expect(getViewForPath('/life/import/2')).toBeNull();
    expect(getLifeGoalsPath()).toBe('/life/goals');
    expect(getViewForPath('/life/goals')).toBe('life');
    expect(getLifeDashboardPath()).toBe('/life/dashboard');
    expect(getViewForPath('/life/dashboard')).toBe('life');
    expect(getLifeScoresPath()).toBe('/life/scores');
    expect(getViewForPath('/life/scores')).toBe('life');
    expect(getLifeCorrelationsPath()).toBe('/life/correlations');
    expect(getViewForPath('/life/correlations')).toBe('life');
  });
});
