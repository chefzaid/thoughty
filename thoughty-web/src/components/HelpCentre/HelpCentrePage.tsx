import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { loadHelpContent, resolveHelpLocation } from '../../help/content';
import type { HelpContent } from '../../help/types';
import {
  getChosenLanguagePath,
  getLocalizedPublicPage,
  getPublicPathForView,
  type PageLanguageState,
  type TranslationFunction,
} from '../../types';
import { LANGUAGE_CHOICES } from '../../utils/language';
import type { Language } from '../../utils/translations';
import Footer from '../Footer/Footer';
import LoadingSpinner from '../LoadingSpinner/LoadingSpinner';
import HelpArticlePage from './HelpArticlePage';
import HelpCategoryPage from './HelpCategoryPage';
import HelpHome from './HelpHome';
import { helpPath } from './helpLinks';
import HelpPageMeta from './HelpPageMeta';
import '../IntroPage/IntroPage.css';
import './HelpCentre.css';

export interface HelpCentrePageProps {
  readonly theme?: 'light' | 'dark';
  readonly t: TranslationFunction;
  /** The language of the path (`/help`, `/fr/help` or `/es/help`), which the articles are read in. */
  readonly language: Language;
  readonly isAuthenticated?: boolean;
  /** Back to the app, for a signed-in writer. */
  readonly onOpenJournal: () => void;
}

type Loaded = { readonly language: Language; readonly content: HelpContent | null; readonly failed: boolean };

/** Reads the articles of the language, again when it changes or when the reader asks after a failure. */
function useHelpContent(language: Language) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let active = true;
    loadHelpContent(language).then(
      (content) => { if (active) setLoaded({ language, content, failed: false }); },
      () => { if (active) setLoaded({ language, content: null, failed: true }); },
    );
    return () => { active = false; };
  }, [language, attempt]);

  const current = loaded?.language === language ? loaded : null;
  return { content: current?.content ?? null, failed: current?.failed ?? false, retry: () => { setLoaded(null); setAttempt((n) => n + 1); } };
}

/**
 * The help centre (`/help`, `/fr/help`, `/es/help`): a search and the topics, each topic's articles, and each article with
 * its steps and screenshots. Public, for visitors and signed-in writers alike, and read in the path's language.
 */
function HelpCentrePage({ theme = 'dark', t, language, isAuthenticated = false, onOpenJournal }: Readonly<HelpCentrePageProps>) {
  const location = useLocation();
  const subpath = getLocalizedPublicPage(location.pathname)?.subpath ?? '';
  const { content, failed, retry } = useHelpContent(language);

  let body;
  if (failed) {
    body = (
      <div className="help-status" role="alert">
        <HelpPageMeta title={t('helpCenterTitle')} description={t('helpMetaDescription')} />
        <p>{t('helpLoadError')}</p>
        <button type="button" className="intro-btn secondary" onClick={retry}>{t('helpRetry')}</button>
      </div>
    );
  } else if (content) {
    const where = resolveHelpLocation(content, subpath);
    const props = { content, language, t, isAuthenticated };
    if (where.kind === 'home') body = <HelpHome {...props} />;
    else if (where.kind === 'category') body = <HelpCategoryPage {...props} category={where.category} />;
    else if (where.kind === 'article') body = <HelpArticlePage {...props} article={where.article} />;
    else {
      body = (
        <div className="help-status">
          <HelpPageMeta title={t('helpNotFoundTitle')} description={t('helpMetaDescription')} />
          <h1>{t('helpNotFoundTitle')}</h1>
          <p>{t('helpNotFoundBody')}</p>
          <Link className="intro-btn secondary" to={helpPath(language)}>{t('helpBackHome')}</Link>
        </div>
      );
    }
  } else {
    body = <LoadingSpinner />;
  }

  return (
    <div className={`intro-page help-centre ${theme === 'light' ? 'light' : 'dark'}`}>
      <header className="help-header">
        <Link className="help-brand" to={helpPath(language)}>
          <img src="/thoughty-logo.svg" alt="" />
          <span>{t('helpCenterTitle')}</span>
        </Link>
        <nav className="help-header-links" aria-label={t('helpHeaderNavLabel')}>
          {/* The same page in each other language, named in that language */}
          {LANGUAGE_CHOICES.filter(({ code }) => code !== language).map(({ code, name }) => (
            <Link
              key={code}
              to={getChosenLanguagePath({ view: 'help', subpath }, code)}
              state={{ pageLanguage: code } satisfies PageLanguageState}
              hrefLang={code}
              lang={code}
            >
              {name}
            </Link>
          ))}
          {isAuthenticated
            ? <button type="button" className="intro-btn primary" onClick={onOpenJournal}>{t('helpBackToApp')}</button>
            : <a className="intro-btn primary" href={getPublicPathForView('login')}>{t('signIn')}</a>}
        </nav>
      </header>
      <main className="help-main">{body}</main>
      <Footer t={t} theme={theme} />
    </div>
  );
}

export default HelpCentrePage;
