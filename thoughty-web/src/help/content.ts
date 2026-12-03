import type { Language } from '../utils/translations';
import type { HelpArticle, HelpCategoryId, HelpContent } from './types';

/** Each language's articles, a chunk of its own: neither the app's bundle nor a reader of another language carries it. */
const LOADERS: Record<Language, () => Promise<{ default: HelpContent }>> = {
  en: () => import('./en/index'),
  fr: () => import('./fr/index'),
  es: () => import('./es/index'),
};

/** The help centre's articles in one language, loaded only when the help centre opens. */
export function loadHelpContent(language: Language): Promise<HelpContent> {
  return LOADERS[language]().then((module) => module.default);
}

/** What a path below the help centre names: its home, a topic, an article, or nothing it knows. */
export type HelpLocation =
  | { readonly kind: 'home' }
  | { readonly kind: 'category'; readonly category: HelpCategoryId }
  | { readonly kind: 'article'; readonly article: HelpArticle }
  | { readonly kind: 'notFound' };

export function resolveHelpLocation(content: HelpContent, subpath: string): HelpLocation {
  const parts = subpath.split('/').filter(Boolean);
  if (parts.length === 0) return { kind: 'home' };
  const category = (Object.keys(content.categories) as HelpCategoryId[]).find((id) => id === parts[0]);
  if (!category || parts.length > 2) return { kind: 'notFound' };
  if (parts.length === 1) return { kind: 'category', category };
  const article = content.articles.find((candidate) => candidate.category === category && candidate.id === parts[1]);
  return article ? { kind: 'article', article } : { kind: 'notFound' };
}

/** The articles of a topic, in the order their language's index lists them. */
export function articlesOf(content: HelpContent, category: HelpCategoryId): HelpArticle[] {
  return content.articles.filter((article) => article.category === category);
}
