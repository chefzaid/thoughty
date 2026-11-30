import { Link } from 'react-router-dom';

import type { HelpCategoryId } from '../../help/types';
import { helpCategoryPath, helpPath, type HelpViewProps } from './helpLinks';

interface HelpBreadcrumbsProps extends Pick<HelpViewProps, 'content' | 'language' | 't'> {
  readonly category: HelpCategoryId;
  /** The article being read, after its topic; none on the topic's own page. */
  readonly articleTitle?: string;
}

/** Where the page sits: the help centre, its topic, and the article (marked as the current page). */
function HelpBreadcrumbs({ content, language, t, category, articleTitle }: Readonly<HelpBreadcrumbsProps>) {
  const categoryTitle = content.categories[category].title;
  return (
    <nav className="help-breadcrumbs" aria-label={t('helpBreadcrumbLabel')}>
      <ol>
        <li><Link to={helpPath(language)}>{t('helpCenterTitle')}</Link></li>
        {articleTitle
          ? (
            <>
              <li><Link to={helpCategoryPath(language, category)}>{categoryTitle}</Link></li>
              <li aria-current="page">{articleTitle}</li>
            </>
          )
          : <li aria-current="page">{categoryTitle}</li>}
      </ol>
    </nav>
  );
}

export default HelpBreadcrumbs;
