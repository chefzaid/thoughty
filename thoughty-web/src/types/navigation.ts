// Navigation and view types

export type ViewType = 'welcome' | 'journal' | 'feed' | 'messages' | 'memoir' | 'memoirSimple' | 'tags' | 'people' | 'tasks' | 'profile' | 'diaries' | 'stats' | 'review' | 'life' | 'importExport' | 'recycleBin' | 'moderation' | 'adminAiModels' | 'adminAiUsage' | 'adminAiAccess' | 'adminSettings';
export type PublicViewType = 'intro' | 'login' | 'register' | 'completeSignUp' | 'resetPassword' | 'verifyEmail' | 'unsubscribe' | 'about' | 'privacy' | 'terms' | 'contact' | 'feedback' | 'blog' | 'memoirQuestions' | 'journalTemplates' | 'compareDayOne' | 'compareStoryworth' | 'compareRosebud' | 'help';
export type DiaryScopedViewType = 'journal' | 'diaries' | 'tasks' | 'stats' | 'importExport';
export type DiaryReturnViewType = Exclude<DiaryScopedViewType, 'diaries'>;
export type ImportExportSection = 'export' | 'import' | 'book';
export type CloudExportFormat = 'txt' | 'json' | 'md';
export type ImportExportFormat = CloudExportFormat | 'csv' | 'pdf' | 'html' | 'epub' | 'zip';

const DIARY_SCOPED_VIEWS = new Set<ViewType>(['journal', 'diaries', 'tasks', 'stats', 'importExport']);
const DIARY_RETURN_VIEWS = new Set<DiaryReturnViewType>(['journal', 'tasks', 'stats', 'importExport']);
const IMPORT_EXPORT_SECTIONS = new Set<ImportExportSection>(['export', 'import', 'book']);
const IMPORT_EXPORT_FORMATS = new Set<ImportExportFormat>(['txt', 'json', 'md', 'csv', 'pdf', 'html', 'epub', 'zip']);

function normalizePath(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname;
}

function getViewFromPath<TView extends string>(paths: Record<TView, string>, pathname: string): TView | null {
  const normalizedPath = normalizePath(pathname);
  const matchedEntry = (Object.entries(paths) as [TView, string][])
    .find(([, path]) => path === normalizedPath);

  return matchedEntry?.[0] ?? null;
}

export const VIEW_PATHS: Record<ViewType, string> = {
  welcome: '/welcome',
  journal: '/journal',
  feed: '/feed',
  messages: '/messages',
  memoir: '/memoir',
  memoirSimple: '/memoir/simple',
  tags: '/tags',
  people: '/people',
  tasks: '/tasks',
  profile: '/profile',
  diaries: '/diaries',
  stats: '/stats',
  review: '/review',
  life: '/life',
  importExport: '/import-export',
  recycleBin: '/recycle-bin',
  moderation: '/admin/moderation',
  adminAiModels: '/admin/ai-models',
  adminAiUsage: '/admin/ai-usage',
  adminAiAccess: '/admin/ai-access',
  adminSettings: '/admin/settings',
};

/** The Admin area's pages, which the navigation offers an admin alone (the API refuses anyone else). */
export const ADMIN_VIEWS = ['moderation', 'adminAiModels', 'adminAiUsage', 'adminAiAccess', 'adminSettings'] as const satisfies readonly ViewType[];

/** Addresses a page had before it moved, each still opening it (the moderation page was under Social). */
export const MOVED_VIEW_PATHS: Readonly<Record<string, ViewType>> = { '/moderation': 'moderation' };

export const PUBLIC_VIEW_PATHS: Record<PublicViewType, string> = {
  intro: '/',
  login: '/login',
  register: '/register',
  completeSignUp: '/complete-sign-up',
  resetPassword: '/reset-password',
  verifyEmail: '/verify-email',
  unsubscribe: '/unsubscribe',
  about: '/about',
  privacy: '/privacy',
  terms: '/terms',
  contact: '/contact',
  feedback: '/feedback',
  blog: '/blog',
  memoirQuestions: '/memoir-questions',
  journalTemplates: '/journal-templates',
  compareDayOne: '/compare/day-one',
  compareStoryworth: '/compare/storyworth',
  compareRosebud: '/compare/rosebud',
  help: '/help',
};

export function getPathForView(view: ViewType): string {
  return VIEW_PATHS[view];
}

/**
 * A Life tracking area's own page, `/life/<area id>`, the templates' page, `/life/setup`, the check-in, the spreadsheet
 * import, the goals, the dashboards, the area scores, the life timeline and the year outlook (ADR 0029).
 */
const LIFE_AREA_PATH = /^\/life\/(?:[1-9]\d*|setup|check-in|import|goals|dashboard|scores|correlations|timeline|outlook)$/;

/** The address of a Life tracking area's page. */
export function getLifeAreaPath(areaId: number): string {
  return `${VIEW_PATHS.life}/${areaId}`;
}

/**
 * The address of Life tracking's setup from the templates, `/life/setup`: where "Add from a template" leads, and where
 * the first-run onboarding's "Track my life" choice can land once Life tracking is turned on.
 */
export function getLifeSetupPath(): string {
  return `${VIEW_PATHS.life}/setup`;
}

/** The address of Life tracking's periodic check-in, `/life/check-in`, where its reminder leads. */
export function getLifeCheckInPath(): string {
  return `${VIEW_PATHS.life}/check-in`;
}

/** The address of Life tracking's spreadsheet import, `/life/import` (ADR 0029 › Bringing history in). */
export function getLifeImportPath(): string {
  return `${VIEW_PATHS.life}/import`;
}

/** The address of Life tracking's goals, habits and week program, `/life/goals` (ADR 0029 › Goals, targets and habits). */
export function getLifeGoalsPath(): string {
  return `${VIEW_PATHS.life}/goals`;
}

/** The address of Life tracking's dashboards, `/life/dashboard` (ADR 0029 › Area scores and dashboards). */
export function getLifeDashboardPath(): string {
  return `${VIEW_PATHS.life}/dashboard`;
}

/** The address of Life tracking's area scores and wheel of life, `/life/scores` (ADR 0029 › Area scores and dashboards). */
export function getLifeScoresPath(): string {
  return `${VIEW_PATHS.life}/scores`;
}

/** The address of Life tracking's correlations, `/life/correlations` (ADR 0029 › Correlations). */
export function getLifeCorrelationsPath(): string {
  return `${VIEW_PATHS.life}/correlations`;
}

/** The address of Life tracking's life timeline, `/life/timeline` (ADR 0029 › Life timeline, events and state spans). */
export function getLifeTimelinePath(): string {
  return `${VIEW_PATHS.life}/timeline`;
}

/**
 * The address of Life tracking's year outlook, `/life/outlook`, or of one year's, `/life/outlook?year=2027`
 * (ADR 0029 › The year's outlook and intentions).
 */
export function getLifeOutlookPath(year?: number): string {
  return year === undefined ? `${VIEW_PATHS.life}/outlook` : `${VIEW_PATHS.life}/outlook?year=${year}`;
}

/**
 * The page a path opens: its own, the one that moved from it (whose route then redirects to its new address),
 * or Life tracking for one of its areas or its setup.
 */
export function getViewForPath(pathname: string): ViewType | null {
  const path = normalizePath(pathname);
  if (LIFE_AREA_PATH.test(path)) return 'life';
  return getViewFromPath(VIEW_PATHS, pathname) ?? MOVED_VIEW_PATHS[path] ?? null;
}

/**
 * The public pages search engines index, each in every interface language and the path deciding which:
 * English at the page's own path (also the address for any other language, `x-default`), French under
 * `/fr` and Spanish under `/es` (`/fr/` and `/es/` for the presentation page). The sign-in, sign-up and
 * emailed-link pages are not among them.
 */
export const LOCALIZED_PUBLIC_VIEWS = [
  'intro', 'about', 'blog', 'memoirQuestions', 'journalTemplates', 'compareDayOne', 'compareStoryworth', 'compareRosebud', 'feedback', 'contact', 'privacy', 'terms', 'help',
] as const satisfies readonly PublicViewType[];

/**
 * The localized pages whose path also opens the pages below it, in the same languages: the help centre
 * (`/help`, a topic at `/help/<topic>`, an article at `/help/<topic>/<article>`, and the same under `/fr` and `/es`).
 */
const PUBLIC_VIEWS_WITH_SUBPAGES = ['help'] as const satisfies readonly LocalizedPublicView[];
export type LocalizedPublicView = typeof LOCALIZED_PUBLIC_VIEWS[number];

/**
 * The languages of the public pages' paths, the interface languages (`Language` in utils/translations,
 * not imported so the build's Node scripts can read this file alone); the first is the one without a prefix.
 */
export const PAGE_LANGUAGES = ['en', 'fr', 'es'] as const;
export type PageLanguage = typeof PAGE_LANGUAGES[number];
export const DEFAULT_PAGE_LANGUAGE: PageLanguage = PAGE_LANGUAGES[0];
const LANGUAGE_PATH_PREFIXES: Record<PageLanguage, string> = { en: '', fr: '/fr', es: '/es' };

/** A localized public page and the language its path asks for. */
export interface LocalizedPublicPage {
  readonly view: LocalizedPublicView;
  readonly language: PageLanguage;
  /** The part of the path below the page's own (`/writing/composer` for a help article), or empty. */
  readonly subpath?: string;
}

function isLocalizedPublicView(view: PublicViewType | null): view is LocalizedPublicView {
  return (LOCALIZED_PUBLIC_VIEWS as readonly (PublicViewType | null)[]).includes(view);
}

/** The path of a public page; a localized one in `language` (English by default), the others as they are. */
export function getPublicPathForView(view: PublicViewType, language: PageLanguage = DEFAULT_PAGE_LANGUAGE): string {
  const path = PUBLIC_VIEW_PATHS[view];
  const prefix = isLocalizedPublicView(view) ? LANGUAGE_PATH_PREFIXES[language] : '';
  if (!prefix) return path;
  return path === '/' ? `${prefix}/` : `${prefix}${path}`;
}

/** The localized public page a path opens and the language it asks for, or null for any other path. */
export function getLocalizedPublicPage(pathname: string): LocalizedPublicPage | null {
  const path = normalizePath(pathname);
  const prefixed = PAGE_LANGUAGES.find((language) => {
    const prefix = LANGUAGE_PATH_PREFIXES[language];
    return prefix !== '' && (path === prefix || path.startsWith(`${prefix}/`));
  });
  const language = prefixed ?? DEFAULT_PAGE_LANGUAGE;
  const pagePath = path.slice(LANGUAGE_PATH_PREFIXES[language].length) || '/';
  const view = getViewFromPath(PUBLIC_VIEW_PATHS, pagePath);
  if (isLocalizedPublicView(view)) return { view, language };
  const parent = PUBLIC_VIEWS_WITH_SUBPAGES.find((candidate) => pagePath.startsWith(`${PUBLIC_VIEW_PATHS[candidate]}/`));
  return parent ? { view: parent, language, subpath: pagePath.slice(PUBLIC_VIEW_PATHS[parent].length) } : null;
}

/** The address of a localized page (and the page below it, if any) in `language`. */
export function getLocalizedPagePath(page: Pick<LocalizedPublicPage, 'view' | 'subpath'>, language: PageLanguage): string {
  return getPublicPathForView(page.view, language) + (page.subpath ?? '');
}

/**
 * The query parameter by which an address asks for its page in a language (`/help?lang=en`). The English
 * address is also every other language's, so without it a reader whose language is another is sent to theirs.
 */
export const PAGE_LANGUAGE_PARAM = 'lang';

/** The history state of a click on a language switch, which asks for the page's language like the parameter. */
export interface PageLanguageState {
  readonly pageLanguage: PageLanguage;
}

function asPageLanguage(value: unknown): PageLanguage | null {
  return (PAGE_LANGUAGES as readonly unknown[]).includes(value) ? value as PageLanguage : null;
}

/**
 * The language the reader explicitly asked a page in: a click on a language switch (its history state), or
 * else the address's `lang` parameter; null when they asked for none.
 */
export function getChosenPageLanguage(search: string, state: unknown): PageLanguage | null {
  const clicked = typeof state === 'object' && state !== null
    ? asPageLanguage((state as Partial<PageLanguageState>).pageLanguage)
    : null;
  return clicked ?? asPageLanguage(new URLSearchParams(search).get(PAGE_LANGUAGE_PARAM));
}

/** The address a language link opens a localized page at: the English one names its language, being every language's. */
export function getChosenLanguagePath(page: Pick<LocalizedPublicPage, 'view' | 'subpath'>, language: PageLanguage): string {
  const path = getLocalizedPagePath(page, language);
  return language === DEFAULT_PAGE_LANGUAGE ? `${path}?${PAGE_LANGUAGE_PARAM}=${language}` : path;
}

/** A query string without its `lang` parameter, for the page opened in another language. */
export function withoutPageLanguageParam(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(PAGE_LANGUAGE_PARAM);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}

/** A localized page's address in each language, and the one for every other language (`x-default`). */
export function getPublicPageAlternates(
  view: LocalizedPublicView,
  subpath = '',
): readonly { readonly hreflang: string; readonly path: string }[] {
  return [
    ...PAGE_LANGUAGES.map((language) => ({ hreflang: language, path: getLocalizedPagePath({ view, subpath }, language) })),
    { hreflang: 'x-default', path: getLocalizedPagePath({ view, subpath }, DEFAULT_PAGE_LANGUAGE) },
  ];
}

export function getPublicViewForPath(pathname: string): PublicViewType | null {
  return getLocalizedPublicPage(pathname)?.view ?? getViewFromPath(PUBLIC_VIEW_PATHS, pathname);
}

export function viewSupportsDiarySearch(view: ViewType): view is DiaryScopedViewType {
  return DIARY_SCOPED_VIEWS.has(view);
}

export function formatDiarySearchParam(diaryId: number | null): string {
  return diaryId === null ? 'all' : String(diaryId);
}

export function parseDiarySearchParam(searchParams: URLSearchParams): number | null | undefined {
  const rawDiary = searchParams.get('diary');
  if (rawDiary === null) {
    return undefined;
  }

  if (rawDiary === 'all') {
    return null;
  }

  const diaryId = Number.parseInt(rawDiary, 10);
  if (!Number.isInteger(diaryId) || diaryId <= 0) {
    return undefined;
  }

  return diaryId;
}

export function parseDiaryReturnView(searchParams: URLSearchParams): DiaryReturnViewType | null {
  const rawView = searchParams.get('from');
  if (!rawView) {
    return null;
  }

  return DIARY_RETURN_VIEWS.has(rawView as DiaryReturnViewType)
    ? rawView as DiaryReturnViewType
    : null;
}

export function parseImportExportSection(searchParams: URLSearchParams): ImportExportSection | undefined {
  const rawSection = searchParams.get('section');
  if (!rawSection) {
    return undefined;
  }

  return IMPORT_EXPORT_SECTIONS.has(rawSection as ImportExportSection)
    ? rawSection as ImportExportSection
    : undefined;
}

export function parseImportExportFormat(searchParams: URLSearchParams): ImportExportFormat | undefined {
  const rawFormat = searchParams.get('format');
  if (!rawFormat) {
    return undefined;
  }

  return IMPORT_EXPORT_FORMATS.has(rawFormat as ImportExportFormat)
    ? rawFormat as ImportExportFormat
    : undefined;
}

export function parseBooleanSearchParam(searchParams: URLSearchParams, key: string): boolean | undefined {
  const rawValue = searchParams.get(key);
  if (rawValue === null) {
    return undefined;
  }

  if (rawValue === 'true') {
    return true;
  }

  if (rawValue === 'false') {
    return false;
  }

  return undefined;
}

export function parseEntrySearchParam(searchParams: URLSearchParams): number | undefined {
  const rawEntryId = searchParams.get('entry');
  if (!rawEntryId) {
    return undefined;
  }

  const entryId = Number.parseInt(rawEntryId, 10);
  if (!Number.isInteger(entryId) || entryId <= 0) {
    return undefined;
  }

  return entryId;
}


export interface ProfileStats {
  totalEntries: number;
  uniqueTags: number;
  firstEntryYear: number;
}
