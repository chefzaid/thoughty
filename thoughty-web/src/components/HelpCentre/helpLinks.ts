import { helpSubpath } from '../../help/paths';
import type { HelpArticle, HelpCategoryId, HelpContent } from '../../help/types';
import { getLocalizedPagePath, type TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';

/** The address of the help centre's home, or of a page below it, in a language. */
export function helpPath(language: Language, subpath = ''): string {
  return getLocalizedPagePath({ view: 'help', subpath }, language);
}

export function helpCategoryPath(language: Language, category: HelpCategoryId): string {
  return helpPath(language, helpSubpath(category));
}

export function helpArticlePath(language: Language, article: Pick<HelpArticle, 'category' | 'id'>): string {
  return helpPath(language, helpSubpath(article.category, article.id));
}

/** Where a help screenshot is served from (written by `npm run help:screenshots`). */
export function helpScreenshotSrc(language: Language, id: string): string {
  return `/help-screenshots/${language}/${id}.webp`;
}

/** What every page of the help centre is drawn from. */
export interface HelpViewProps {
  readonly content: HelpContent;
  readonly language: Language;
  readonly t: TranslationFunction;
  readonly isAuthenticated: boolean;
}
