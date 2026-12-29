import { getPublicPathForView, type PublicViewType, type TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import PublicLibraryShell from './PublicLibraryShell';

export type CompareTarget = 'dayOne' | 'storyworth' | 'rosebud';

interface CompareConfig {
  readonly view: PublicViewType;
  readonly name: string;
  readonly keyPrefix: 'compareDayOne' | 'compareStoryworth' | 'compareRosebud';
  readonly signedInTarget: 'import' | 'memoir';
  readonly crossLinkPath: (language: Language) => string;
}

const COMPARE_CONFIGS: Record<CompareTarget, CompareConfig> = {
  dayOne: {
    view: 'compareDayOne',
    name: 'Day One',
    keyPrefix: 'compareDayOne',
    signedInTarget: 'import',
    crossLinkPath: (language) => `${getPublicPathForView('help', language)}/importing-and-exporting/import-day-one`,
  },
  storyworth: {
    view: 'compareStoryworth',
    name: 'Storyworth',
    keyPrefix: 'compareStoryworth',
    signedInTarget: 'memoir',
    crossLinkPath: (language) => getPublicPathForView('memoirQuestions', language),
  },
  rosebud: {
    view: 'compareRosebud',
    name: 'Rosebud',
    keyPrefix: 'compareRosebud',
    signedInTarget: 'import',
    crossLinkPath: (language) => getPublicPathForView('journalTemplates', language),
  },
};

const ROWS = [
  { key: 'Focus', rowKey: 'compareRowFocus', thoughtyKey: 'compareThoughtyFocus' },
  { key: 'Privacy', rowKey: 'compareRowPrivacy', thoughtyKey: 'compareThoughtyPrivacy' },
  { key: 'Ai', rowKey: 'compareRowAi', thoughtyKey: 'compareThoughtyAi' },
  { key: 'Export', rowKey: 'compareRowExport', thoughtyKey: 'compareThoughtyExport' },
  { key: 'Book', rowKey: 'compareRowBook', thoughtyKey: 'compareThoughtyBook' },
  { key: 'Price', rowKey: 'compareRowPrice', thoughtyKey: 'compareThoughtyPrice' },
] as const;

export interface ComparePageProps {
  readonly target: CompareTarget;
  readonly theme?: 'light' | 'dark';
  readonly t: TranslationFunction;
  readonly language: Language;
  readonly isAuthenticated?: boolean;
  readonly onSignUp: () => void;
  readonly onOpenImport: () => void;
  readonly onOpenMemoir: () => void;
  readonly onBackHome: () => void;
}

/**
 * Factual side-by-side comparison pages against Day One, Storyworth and Rosebud (privacy, AI handling, export,
 * printed book, price), each ending in the matching importer or the memoir start page.
 */
function ComparePage({
  target,
  theme,
  t,
  language,
  isAuthenticated,
  onSignUp,
  onOpenImport,
  onOpenMemoir,
  onBackHome,
}: Readonly<ComparePageProps>) {
  const config = COMPARE_CONFIGS[target];
  const p = config.keyPrefix;
  const openMatching = config.signedInTarget === 'memoir' ? onOpenMemoir : onOpenImport;
  const otherTargets = (Object.keys(COMPARE_CONFIGS) as CompareTarget[]).filter((each) => each !== target);

  return (
    <PublicLibraryShell
      theme={theme}
      t={t}
      meta={{ title: t(`${p}MetaTitle`), description: t(`${p}MetaDescription`) }}
      eyebrow={t('compareEyebrow')}
      title={t(`${p}Title`)}
      subtitle={t(`${p}Subtitle`)}
      action={isAuthenticated
        ? { label: t(`${p}ActionSignedIn`), onClick: openMatching }
        : { label: t(`${p}ActionVisitor`), onClick: onSignUp }}
      onBackHome={onBackHome}
      closing={{
        title: t(`${p}CtaTitle`),
        body: t(`${p}CtaBody`),
        linkHref: config.crossLinkPath(language),
        linkLabel: t(`${p}CrossLink`),
      }}
    >
      <section className="landing-section" aria-label={t('compareTableCaption', { competitor: config.name })}>
        <div className="library-compare-scroll">
          <table className="library-compare-table">
            <caption className="sr-only">{t('compareTableCaption', { competitor: config.name })}</caption>
            <thead>
              <tr>
                <th scope="col">{t('compareColFeature')}</th>
                <th scope="col">{t('compareColThoughty')}</th>
                <th scope="col">{config.name}</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{t(row.rowKey)}</th>
                  <td>{t(row.thoughtyKey)}</td>
                  <td>{t(`${p}${row.key}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="library-note">{t('compareReviewedNote')}</p>
      </section>

      <section className="landing-section">
        <div className="library-chapters">
          <article className="library-card" aria-labelledby="compare-when-theirs">
            <h2 id="compare-when-theirs">{t('compareWhenCompetitor', { competitor: config.name })}</h2>
            <p className="library-template-text">{t(`${p}WhenTheirs`)}</p>
          </article>
          <article className="library-card" aria-labelledby="compare-when-ours">
            <h2 id="compare-when-ours">{t('compareWhenThoughty')}</h2>
            <p className="library-template-text">{t(`${p}WhenOurs`)}</p>
          </article>
        </div>

        <nav className="library-compare-links" aria-label={t('compareAlsoCompare')}>
          <span className="library-note">{t('compareAlsoCompare')}:</span>
          {otherTargets.map((other) => (
            <a
              key={other}
              className="library-cross-link"
              href={getPublicPathForView(COMPARE_CONFIGS[other].view, language)}
            >
              {t(`${COMPARE_CONFIGS[other].keyPrefix}Title`)}
            </a>
          ))}
        </nav>
      </section>
    </PublicLibraryShell>
  );
}

export default ComparePage;
