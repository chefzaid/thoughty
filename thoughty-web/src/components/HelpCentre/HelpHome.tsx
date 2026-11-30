import { useMemo, useState, type SubmitEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { articlesOf } from '../../help/content';
import { buildHelpSearchIndex, searchHelp } from '../../help/search';
import { HELP_CATEGORY_IDS } from '../../help/types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import HelpArticleList from './HelpArticleList';
import { helpCategoryPath, type HelpViewProps } from './helpLinks';
import HelpPageMeta from './HelpPageMeta';

const QUERY_PARAM = 'q';

/**
 * The help centre's home: a search over every article of the language (in the browser, ignoring case and
 * accents; the address keeps it, `?q=`, so Back returns to the results) and the topics.
 */
function HelpHome({ content, language, t }: Readonly<HelpViewProps>) {
  const [searchParams, setSearchParams] = useSearchParams();
  // The field holds what is typed; the address follows it, so no key is lost while a navigation is on its way
  const [query, setQuery] = useState(() => searchParams.get(QUERY_PARAM) ?? '');
  const index = useMemo(() => buildHelpSearchIndex(content.articles), [content]);
  const results = useMemo(() => searchHelp(index, query), [index, query]);
  const searching = query.trim() !== '';

  const changeQuery = (value: string) => {
    setQuery(value);
    setSearchParams(value ? { [QUERY_PARAM]: value } : {}, { replace: true });
  };

  let status = '';
  if (searching) {
    status = results.length > 0
      ? pluralPhrase(t, 'helpSearchResults', results.length, language)
      : t('helpSearchNoResults', { query: query.trim() });
  }

  return (
    <>
      <HelpPageMeta title={t('helpCenterTitle')} description={t('helpMetaDescription')} />
      <section className="help-hero">
        <h1>{t('helpHomeTitle')}</h1>
        <p>{t('helpHomeIntro')}</p>
        <form role="search" className="help-search" onSubmit={(event: SubmitEvent<HTMLFormElement>) => event.preventDefault()}>
          <label htmlFor="help-search-input">{t('helpSearchLabel')}</label>
          <input
            id="help-search-input"
            type="search"
            value={query}
            placeholder={t('helpSearchPlaceholder')}
            autoComplete="off"
            onChange={(event) => changeQuery(event.target.value)}
          />
        </form>
        <p className="help-search-status" role="status">{status}</p>
      </section>

      {searching && results.length > 0 && (
        <section className="help-section" aria-labelledby="help-results-heading">
          <h2 id="help-results-heading">{t('helpSearchResultsHeading')}</h2>
          <HelpArticleList articles={results} language={language} />
        </section>
      )}

      <section className="help-section" aria-labelledby="help-topics-heading">
        <h2 id="help-topics-heading">{t('helpTopicsHeading')}</h2>
        <ul className="help-topics">
          {HELP_CATEGORY_IDS.map((category) => {
            const count = articlesOf(content, category).length;
            return (
              <li key={category}>
                <h3><Link to={helpCategoryPath(language, category)}>{content.categories[category].title}</Link></h3>
                <p>{content.categories[category].summary}</p>
                <p className="help-topic-count">
                  {count > 0 ? pluralPhrase(t, 'helpArticleCount', count, language) : t('helpTopicOverviewOnly')}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

export default HelpHome;
