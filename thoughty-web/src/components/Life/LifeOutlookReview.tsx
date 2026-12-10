import type { LifeOutlook } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import type { LifeScoreBoard } from './lifeAreaScores';
import { compareWithHope, outlookOf, outlookRowName, yearScore, type OutlookRow } from './lifeOutlook';
import { scoreFormat } from './lifeScoreCharts';
import { LifeTableScroll } from './LifeScoreTables';

interface LifeOutlookReviewProps {
  readonly year: number;
  readonly rows: readonly OutlookRow[];
  readonly outlooks: readonly LifeOutlook[];
  readonly board: LifeScoreBoard | null;
  /** The year is the writer's current one: its scores are so far. */
  readonly current: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * How a year went beside what was hoped for it: each row with an outlook, its hope, the year's score (so far, for the
 * current year) and how the two compare, with the intentions written.
 */
function LifeOutlookReview({ year, rows, outlooks, board, current, language, t }: LifeOutlookReviewProps) {
  const format = scoreFormat(language);
  const caption = t(current ? 'lifeOutlookReviewSoFar' : 'lifeOutlookReviewTitle', { year });
  const shown = rows.flatMap((row) => {
    const outlook = outlookOf(outlooks, year, row.areaId);
    return outlook ? [{ row, outlook }] : [];
  });
  if (shown.length === 0) return <p className="life-muted">{t('lifeOutlookReviewNone', { year })}</p>;

  const verdict = (hope: number | null, score: number | undefined) => {
    if (hope === null || score === undefined) return '—';
    const compared = compareWithHope(hope, score);
    if (compared.kind === 'met') return t('lifeOutlookMet');
    return t(compared.kind === 'above' ? 'lifeOutlookAbove' : 'lifeOutlookBelow', { difference: format(compared.difference) });
  };

  return (
    <>
      <p className="life-muted">{t('lifeOutlookReviewHint')}</p>
      <LifeTableScroll label={caption}>
        <table className="life-grid life-scores-table life-outlook-table">
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">{t('lifeOutlookArea')}</th>
              <th scope="col">{t('lifeOutlookHope')}</th>
              <th scope="col">{t('lifeOutlookScore')}</th>
              <th scope="col">{t('lifeOutlookCompared')}</th>
              <th scope="col">{t('lifeOutlookIntention')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ row, outlook }) => {
              const score = board ? yearScore(board, row.areaId, year) : undefined;
              return (
                <tr key={outlook.id}>
                  <th scope="row">{outlookRowName(row, t)}</th>
                  <td>{outlook.hope === null ? t('lifeOutlookNoHope') : t('lifeScoreOutOf', { score: outlook.hope })}</td>
                  <td>{score === undefined ? t('lifeOutlookNoScore') : t('lifeScoreOutOf', { score: format(score) })}</td>
                  <td>{verdict(outlook.hope, score)}</td>
                  <td className="life-outlook-intention privacy-text">{outlook.intention ?? ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </LifeTableScroll>
    </>
  );
}

export default LifeOutlookReview;
