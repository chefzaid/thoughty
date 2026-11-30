import { articlesOf } from '../../help/content';
import type { HelpCategoryId } from '../../help/types';
import HelpArticleList from './HelpArticleList';
import HelpBreadcrumbs from './HelpBreadcrumbs';
import type { HelpViewProps } from './helpLinks';
import HelpInlineText from './HelpInlineText';
import HelpPageMeta from './HelpPageMeta';

/** A topic: what this part of Thoughty does and where it is, then its articles. */
function HelpCategoryPage({ content, language, t, category }: Readonly<HelpViewProps & { category: HelpCategoryId }>) {
  const topic = content.categories[category];
  const articles = articlesOf(content, category);

  return (
    <article className="help-page">
      <HelpPageMeta title={`${topic.title} · ${t('helpCenterTitle')}`} description={topic.summary} />
      <HelpBreadcrumbs content={content} language={language} t={t} category={category} />
      <h1>{topic.title}</h1>
      <p className="help-summary">{topic.summary}</p>
      {topic.intro.map((paragraph) => <p key={paragraph}><HelpInlineText text={paragraph} /></p>)}
      <section className="help-section" aria-labelledby="help-category-articles">
        <h2 id="help-category-articles">{t('helpArticlesHeading')}</h2>
        {articles.length > 0
          ? <HelpArticleList articles={articles} language={language} />
          : <p>{t('helpTopicArticlesComing')}</p>}
      </section>
    </article>
  );
}

export default HelpCategoryPage;
