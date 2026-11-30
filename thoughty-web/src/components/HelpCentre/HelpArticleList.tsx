import { Link } from 'react-router-dom';

import type { HelpArticle } from '../../help/types';
import type { Language } from '../../utils/translations';
import { helpArticlePath } from './helpLinks';

/** Articles as links with their one-line summary: a topic's articles, search results, related articles. */
function HelpArticleList({ articles, language }: Readonly<{ articles: readonly HelpArticle[]; language: Language }>) {
  return (
    <ul className="help-article-list">
      {articles.map((article) => (
        <li key={article.id}>
          <Link to={helpArticlePath(language, article)}>{article.title}</Link>
          <p>{article.summary}</p>
        </li>
      ))}
    </ul>
  );
}

export default HelpArticleList;
