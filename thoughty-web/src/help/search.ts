import type { HelpArticle } from './types';

/** Lower case, without accents or the marks of `HelpInlineText`, so « Tâches » matches "taches" and "**Save**" "save". */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .replaceAll(/[*`’']/g, ' ')
    .toLowerCase();
}

/** Everything an article says, as one searchable text. */
export function articleText(article: HelpArticle): string {
  return [
    ...article.sections.flatMap((section) => [
      section.heading,
      ...(section.paragraphs ?? []),
      ...(section.steps ?? []),
      section.screenshot?.caption ?? '',
    ]),
    ...(article.tips ?? []),
    ...(article.limits ?? []),
  ].join(' ');
}

interface IndexedArticle {
  readonly article: HelpArticle;
  readonly title: string;
  readonly summary: string;
  readonly body: string;
}

export type HelpSearchIndex = readonly IndexedArticle[];

export function buildHelpSearchIndex(articles: readonly HelpArticle[]): HelpSearchIndex {
  return articles.map((article) => ({
    article,
    title: normalizeForSearch(article.title),
    summary: normalizeForSearch(article.summary),
    body: normalizeForSearch(articleText(article)),
  }));
}

/**
 * The articles that hold every word of the query, best first: a word in the title counts most, then in the
 * summary, then in the text; ties keep the help centre's order. Searched in the browser, nothing is sent.
 */
export function searchHelp(index: HelpSearchIndex, query: string): HelpArticle[] {
  const words = normalizeForSearch(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return [];
  return index
    .map((entry, order) => {
      let score = 0;
      for (const word of words) {
        if (entry.title.includes(word)) score += 6;
        else if (entry.summary.includes(word)) score += 3;
        else if (entry.body.includes(word)) score += 1;
        else return null;
      }
      return { article: entry.article, score, order };
    })
    .filter((match): match is { article: HelpArticle; score: number; order: number } => match !== null)
    .sort((left, right) => right.score - left.score || left.order - right.order)
    .map(({ article }) => article);
}
