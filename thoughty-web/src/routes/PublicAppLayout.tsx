import { useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import VisitorPreferencesSwitch from '../components/VisitorPreferences/VisitorPreferencesSwitch';
import { usePublicPageLinks } from '../hooks/usePublicPageLinks';
import { useRouteChangeFocus } from '../hooks/useRouteChangeFocus';
import type { VisitorPreferences } from '../hooks/useVisitorPreferences';
import {
  DEFAULT_PAGE_LANGUAGE,
  getLocalizedPagePath,
  getLocalizedPublicPage,
  getPageLanguages,
  type TranslationFunction,
} from '../types';
import type { Language } from '../utils/translations';
import Redirect from './Redirect';

interface PublicAppLayoutProps {
  readonly children: ReactNode;
  readonly t: TranslationFunction;
  /** The visitor's language and theme, with their switch; null for a signed-in writer, whose settings apply. */
  readonly visitorPreferences?: VisitorPreferences | null;
  /**
   * The language the reader reads in when the path says none (a visitor's pick or browser language, a
   * writer's settings), to which a localized page's English address sends them; null to stay.
   */
  readonly preferredLanguage?: Language | null;
}

function PublicAppLayout({ children, t, visitorPreferences, preferredLanguage = null }: Readonly<PublicAppLayoutProps>) {
  const location = useLocation();
  const navigate = useNavigate();
  const contentRef = useRef<HTMLDivElement>(null);
  // A localized public page is read in its path's language, and its English address is also every
  // other language's: a reader who reads another the page is written in is sent to their own
  const page = getLocalizedPublicPage(location.pathname);
  const pageLanguages = page ? getPageLanguages(page.view) : [];
  const redirectTo = page?.language === DEFAULT_PAGE_LANGUAGE && preferredLanguage && preferredLanguage !== DEFAULT_PAGE_LANGUAGE
    && pageLanguages.includes(preferredLanguage)
    ? getLocalizedPagePath(page, preferredLanguage)
    : null;

  // The same page in another language keeps its place and focus (a help article is a page of its own)
  useRouteChangeFocus(page ? `page:${page.view}${page.subpath ?? ''}` : location.pathname, contentRef);
  usePublicPageLinks(redirectTo ? null : page);

  if (redirectTo) {
    return <Redirect to={{ pathname: redirectTo, search: location.search, hash: location.hash }} replace />;
  }

  // On a localized page the switch shows the path's language and the others the page is written in, and opens
  // the page's address in the one picked
  const switchPreferences = visitorPreferences && page
    ? {
      ...visitorPreferences,
      language: page.language,
      chooseLanguage: (language: Language) => {
        visitorPreferences.chooseLanguage(language);
        if (language !== page.language) {
          navigate({ pathname: getLocalizedPagePath(page, language), search: location.search, hash: location.hash });
        }
      },
    }
    : visitorPreferences;

  return (
    <>
      <a
        href="#public-page-content"
        className="skip-link"
        onClick={() => contentRef.current?.focus()}
      >
        {t('skipToContent')}
      </a>
      {switchPreferences && <VisitorPreferencesSwitch preferences={switchPreferences} languages={page ? pageLanguages : undefined} t={t} />}
      <div id="public-page-content" ref={contentRef} tabIndex={-1}>
        {children}
      </div>
    </>
  );
}

export default PublicAppLayout;
