import { Link } from 'react-router-dom';

import type { HelpArticle, HelpSection } from '../../help/types';
import { getPublicPathForView, getViewForPath, type TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import HelpArticleList from './HelpArticleList';
import HelpBreadcrumbs from './HelpBreadcrumbs';
import { helpScreenshotSrc, type HelpViewProps } from './helpLinks';
import HelpInlineText from './HelpInlineText';
import HelpPageMeta from './HelpPageMeta';

function ArticleSection({ section, index, language }: Readonly<{ section: HelpSection; index: number; language: Language }>) {
  const headingId = `help-section-${index}`;
  return (
    <section className="help-section" aria-labelledby={headingId}>
      <h2 id={headingId}>{section.heading}</h2>
      {section.paragraphs?.map((paragraph) => <p key={paragraph}><HelpInlineText text={paragraph} /></p>)}
      {section.steps && (
        <ol className="help-steps">
          {section.steps.map((step) => <li key={step}><HelpInlineText text={step} /></li>)}
        </ol>
      )}
      {section.screenshot && (
        <figure className="help-figure">
          <img src={helpScreenshotSrc(language, section.screenshot.id)} alt={section.screenshot.alt} loading="lazy" decoding="async" />
          <figcaption>{section.screenshot.caption}</figcaption>
        </figure>
      )}
      {section.policyLinks && (
        <ul className="help-policy-links">
          {section.policyLinks.map((link) => (
            <li key={link.section}>
              <a href={`${getPublicPathForView('privacy', language)}#${link.section}`}>{link.label}</a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function NoteList({ id, heading, items }: Readonly<{ id: string; heading: string; items?: readonly string[] }>) {
  if (!items?.length) return null;
  return (
    <section className={`help-section help-notes help-notes-${id}`} aria-labelledby={`help-${id}`}>
      <h2 id={`help-${id}`}>{heading}</h2>
      <ul>
        {items.map((item) => <li key={item}><HelpInlineText text={item} /></li>)}
      </ul>
    </section>
  );
}

/**
 * Where "Open this in Thoughty" leads: the feature's page, a public one for anyone, a page of the signed-in
 * app for a writer; a visitor signs in first. Null for an article about no page of its own.
 */
function appLink(route: string | undefined, isAuthenticated: boolean, t: TranslationFunction) {
  if (!route) return null;
  const inApp = getViewForPath(new URL(route, 'https://thoughty.invalid').pathname) !== null;
  if (inApp && !isAuthenticated) return { href: getPublicPathForView('login'), label: t('helpSignInToOpen') };
  return { href: route, label: t('helpOpenInApp') };
}

/** An article: its title and summary, its sections with steps and screenshots, tips and limits, and where to go next. */
function HelpArticlePage({ content, language, t, isAuthenticated, article }: Readonly<HelpViewProps & { article: HelpArticle }>) {
  const related = article.related
    .map((id) => content.articles.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is HelpArticle => candidate !== undefined);
  const open = appLink(article.route, isAuthenticated, t);

  return (
    <article className="help-page">
      <HelpPageMeta title={`${article.title} · ${t('helpCenterTitle')}`} description={article.summary} />
      <HelpBreadcrumbs content={content} language={language} t={t} category={article.category} articleTitle={article.title} />
      <h1>{article.title}</h1>
      <p className="help-summary">{article.summary}</p>
      {open && (
        <p className="help-open">
          <Link className="intro-btn primary" to={open.href}>{open.label}</Link>
        </p>
      )}
      {article.sections.map((section, index) => (
        <ArticleSection key={section.heading} section={section} index={index} language={language} />
      ))}
      <NoteList id="tips" heading={t('helpTipsHeading')} items={article.tips} />
      <NoteList id="limits" heading={t('helpLimitsHeading')} items={article.limits} />
      {related.length > 0 && (
        <section className="help-section" aria-labelledby="help-related">
          <h2 id="help-related">{t('helpRelatedHeading')}</h2>
          <HelpArticleList articles={related} language={language} />
        </section>
      )}
      <p className="help-contact">
        {t('helpStillStuck')}{' '}
        <a href={getPublicPathForView('contact', language)}>{t('helpContactLink')}</a>
      </p>
    </article>
  );
}

export default HelpArticlePage;
