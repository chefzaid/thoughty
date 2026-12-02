import type { PrivacySectionId } from '../utils/privacySections.ts';

/**
 * The help centre's content: one typed file per article and language (`src/help/<language>/articles/`),
 * gathered by each language's `index.ts`. Article text is plain sentences where `**Label**` marks a label
 * of the app exactly as it shows in that language and `` `Ctrl+N` `` marks keys and things to type
 * (`HelpInlineText` renders both; a guard test checks every bold label against the app's strings).
 */

/** The topics, in the order the help centre lists them: the menu's groups and the features of docs/features.md. */
export const HELP_CATEGORY_IDS = [
  'getting-started',
  'writing',
  'diaries-and-tags',
  'search-and-filters',
  'highlights-and-memories',
  'stats-and-moods',
  'ai',
  'books-and-memoir',
  'import-and-export',
  'sharing-and-social',
  'messages',
  'privacy-and-account',
  'notifications-and-emails',
  'moderation',
  'troubleshooting',
] as const;

export type HelpCategoryId = typeof HELP_CATEGORY_IDS[number];

/** A screenshot, by the file the screenshot script writes (`public/help-screenshots/<language>/<id>.webp`). */
export interface HelpScreenshot {
  readonly id: string;
  /** What the picture shows, for someone who cannot see it. */
  readonly alt: string;
  readonly caption: string;
}

/** A link from an article to a section of the Privacy Policy, in the article's language. */
export interface HelpPolicyLink {
  /** The words of the link. */
  readonly label: string;
  readonly section: PrivacySectionId;
}

/** A part of an article under its own heading: some text, numbered steps, a screenshot, and links to the policy. */
export interface HelpSection {
  readonly heading: string;
  readonly paragraphs?: readonly string[];
  readonly steps?: readonly string[];
  readonly screenshot?: HelpScreenshot;
  /** Sections of the Privacy Policy that say more, listed under the section. */
  readonly policyLinks?: readonly HelpPolicyLink[];
}

export interface HelpArticle {
  /** Its address in the help centre (`/help/<category>/<id>`), the same in every language. */
  readonly id: string;
  readonly category: HelpCategoryId;
  readonly title: string;
  /** One line: what the article helps with, shown under the title, in the lists and as its search description. */
  readonly summary: string;
  readonly sections: readonly HelpSection[];
  readonly tips?: readonly string[];
  /** What the feature does not do, or the conditions it needs (a setting, a browser, a switch). */
  readonly limits?: readonly string[];
  /** Other articles, by id. */
  readonly related: readonly string[];
  /** The app's page for the feature (`/journal`), opened by "Open this in Thoughty"; none for a concept. */
  readonly route?: string;
}

export interface HelpCategory {
  readonly title: string;
  /** One line under the title in the topic list. */
  readonly summary: string;
  /** The topic page's own text: what this part of Thoughty does and where it is. */
  readonly intro: readonly string[];
}

/** Everything the help centre shows in one language. */
export interface HelpContent {
  readonly categories: Readonly<Record<HelpCategoryId, HelpCategory>>;
  readonly articles: readonly HelpArticle[];
}
