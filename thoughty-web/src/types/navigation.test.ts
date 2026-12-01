import { describe, expect, it } from 'vitest';

import {
  getLocalizedPagePath,
  getLocalizedPublicPage,
  getPublicPageAlternates,
  getPublicPathForView,
  getPublicViewForPath,
  getPathForView,
  getViewForPath,
} from './navigation';

describe('localized public paths', () => {
  it('puts the French public pages under /fr and leaves the others at their only address', () => {
    expect(getPublicPathForView('about')).toBe('/about');
    expect(getPublicPathForView('about', 'fr')).toBe('/fr/about');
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
    expect(getLocalizedPublicPage('/feedback')).toEqual({ view: 'feedback', language: 'en' });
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
      { hreflang: 'x-default', path: '/terms' },
    ]);
  });

  it('reads the pages below the help center, in either language, with their path below it', () => {
    expect(getLocalizedPublicPage('/help')).toEqual({ view: 'help', language: 'en' });
    expect(getLocalizedPublicPage('/help/writing/composer/')).toEqual({ view: 'help', language: 'en', subpath: '/writing/composer' });
    expect(getLocalizedPublicPage('/fr/help/writing')).toEqual({ view: 'help', language: 'fr', subpath: '/writing' });
    expect(getPublicViewForPath('/fr/help/getting-started/first-entry')).toBe('help');
    for (const path of ['/helpful', '/about/team', '/fr/about/team', '/fr/helpful']) {
      expect(getLocalizedPublicPage(path)).toBeNull();
    }
    expect(getLocalizedPagePath({ view: 'help', subpath: '/writing' }, 'fr')).toBe('/fr/help/writing');
    expect(getLocalizedPagePath({ view: 'about' }, 'en')).toBe('/about');
    expect(getPublicPageAlternates('help', '/writing/markdown')).toEqual([
      { hreflang: 'en', path: '/help/writing/markdown' },
      { hreflang: 'fr', path: '/fr/help/writing/markdown' },
      { hreflang: 'x-default', path: '/help/writing/markdown' },
    ]);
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
});
