import { Link } from 'react-router-dom';

import { getLifeScoresPath } from '../../types/navigation';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { lifePeriodText } from '../Life/lifeStatsFormat';
import { useLifeScoreData } from '../Life/useLifeScores';
import { useLifeTimeline } from '../Life/useLifeTimeline';
import { yearLifeSummary } from './yearReviewLife';
import './YearReviewLife.css';

interface YearReviewLifeProps {
  readonly year: number;
  readonly language: Language;
  /** Quiet mode: how many items each log holds is left out, as the year in numbers is. */
  readonly quiet: boolean;
  readonly t: TranslationFunction;
}

/**
 * **Life tracking in the year** (ADR 0029 › Area scores and dashboards), in the year in review while Life tracking is
 * on: the year's life score and each area's, its best and hardest months, and what was done in each log, the earliest
 * first. Worked out from what the Life tracking pages read; the scores and titles follow the privacy blur.
 */
function YearReviewLife({ year, language, quiet, t }: YearReviewLifeProps) {
  const scores = useLifeScoreData(true, { excludeSensitive: true });
  const timeline = useLifeTimeline({ excludeSensitive: true });
  const ready = scores.ready && timeline.ready;
  const failed = scores.failed || timeline.failed;
  const summary = ready ? yearLifeSummary(year, scores.boardOf('year'), scores.boardOf('month'), timeline.items) : null;
  const format = new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const score = (value: number) => t('lifeReviewScore', { score: format.format(value) });
  const month = (period: string) => lifePeriodText('month', period, language, t);
  const empty = summary !== null && summary.life === null && summary.areas.length === 0 && summary.logs.length === 0;

  return (
    <section className="review-card review-life" aria-labelledby="review-life-heading">
      <h2 id="review-life-heading">{t('lifeReviewTitle', { year })}</h2>
      {!ready && !failed && <output className="review-note">{t('lifeLoading')}</output>}
      {failed && <p className="review-note">{t('lifeLoadFailed')}</p>}
      {empty && <p className="review-note">{t('lifeReviewEmpty', { year })}</p>}
      {summary && !empty && (
        <>
          {summary.life !== null && <p className="review-life-score privacy-text">{t('lifeReviewLifeScore', { score: score(summary.life) })}</p>}
          {summary.areas.length > 0 && (
            <ul className="review-life-areas">
              {summary.areas.map(({ area, score: value }) => (
                <li key={area.id}>
                  <span>{[area.icon, area.name].filter(Boolean).join(' ')}</span>
                  <span className="privacy-text">{score(value)}</span>
                </li>
              ))}
            </ul>
          )}
          {summary.best && summary.worst && (
            <p className="privacy-text">
              {t('lifeReviewMonths', { best: month(summary.best.month), bestScore: format.format(summary.best.score), worst: month(summary.worst.month), worstScore: format.format(summary.worst.score) })}
            </p>
          )}
          {summary.logs.length > 0 && (
            <>
              <h3 className="review-subheading">{t('lifeReviewDone')}</h3>
              <ul className="review-life-logs">
                {summary.logs.map(({ log, count, titles }) => (
                  <li key={log.id}>
                    <span className="review-life-log">{quiet ? log.name : pluralPhrase(t, 'lifeReviewLogCount', count, language, { log: log.name })}</span>
                    <span className="privacy-text">{titles.join(', ')}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Link className="review-secondary review-print-hidden" to={getLifeScoresPath()}>{t('lifeAreaScoresOpen')}</Link>
        </>
      )}
    </section>
  );
}

export default YearReviewLife;
