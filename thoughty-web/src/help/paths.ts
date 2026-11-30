import type { HelpCategoryId } from './types.ts';

/** The help centre's own path, below `/help` (`/fr/help` in French), of a topic or an article. */
export function helpSubpath(category: HelpCategoryId, articleId?: string): string {
  return articleId ? `/${category}/${articleId}` : `/${category}`;
}
