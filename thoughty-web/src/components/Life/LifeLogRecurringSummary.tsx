import { useId, useState } from 'react';

import type { LifeLog, LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { dayText, LIFE_LOG_REPEAT_KEYS, moneyText } from './lifeLogs';
import { summarizeRecurringLog, type RecurringLogEntry } from './lifeRecurringCosts';

interface LifeLogRecurringSummaryProps {
  readonly log: LifeLog;
  readonly items: readonly LifeLogItem[];
  readonly language: string;
  readonly onEdit: ((item: LifeLogItem) => void) | null;
  readonly t: TranslationFunction;
}

function dueBadgeText(entry: RecurringLogEntry, language: string, t: TranslationFunction): string {
  if (entry.daysUntil === 0) return t('lifeRecurringDueToday');
  if (entry.daysUntil === 1) return t('lifeRecurringDueTomorrow');
  if (entry.daysUntil !== null && entry.nextRenewal !== null) {
    return `${dayText(entry.nextRenewal, language)} · ${t('lifeRecurringDueInDays', { days: entry.daysUntil })}`;
  }
  if (entry.item.repeatUntil) {
    return t('lifeRecurringEndsOn', { date: dayText(entry.item.repeatUntil, language) });
  }
  return '';
}

/**
 * Shown at the top of any log with active repeating items (such as Subscriptions or recurring bills): summarizes active
 * count, monthly equivalent and yearly cost, and lists renewals or cancel-review dates coming up within 30 days.
 */
function LifeLogRecurringSummary({ log, items, language, onEdit, t }: LifeLogRecurringSummaryProps) {
  const id = useId();
  const [showAll, setShowAll] = useState(false);
  const summary = summarizeRecurringLog(log, items, writersToday());
  if (summary.activeCount === 0) return null;

  const shown = showAll ? summary.entries : summary.upcoming;
  const hasMore = summary.entries.length > summary.upcoming.length;
  const soonest = summary.entries.find((entry) => entry.nextRenewal !== null) ?? null;

  return (
    <section className="life-recurring-summary" aria-labelledby={`${id}-title`}>
      <div className="life-recurring-head">
        <h4 id={`${id}-title`} className="life-recurring-title">
          <span className="codicon codicon-sync" aria-hidden="true" /> {t('lifeRecurringSummaryTitle')}
        </h4>
        <dl className="life-recurring-totals">
          <div>
            <dt>{t('lifeRecurringActiveLabel')}</dt>
            <dd>{pluralPhrase(t, 'lifeRecurringActiveCount', summary.activeCount, resolveLanguage(language))}</dd>
          </div>
          {summary.hasAmounts && (
            <>
              <div>
                <dt>{t('lifeRecurringMonthlyCost')}</dt>
                <dd className="privacy-text">{moneyText(summary.monthlyTotal, summary.currency, language)}</dd>
              </div>
              <div>
                <dt>{t('lifeRecurringYearlyCost')}</dt>
                <dd className="privacy-text">{moneyText(summary.yearlyTotal, summary.currency, language)}</dd>
              </div>
            </>
          )}
        </dl>
      </div>

      {shown.length > 0 ? (
        <div className="life-recurring-upcoming">
          <div className="life-recurring-subhead">
            <span className="life-muted">{t(showAll ? 'lifeRecurringAllTitle' : 'lifeRecurringUpcomingTitle')}</span>
            {hasMore && (
              <button type="button" className="life-button life-button--compact" onClick={() => setShowAll((open) => !open)}>
                {t(showAll ? 'lifeRecurringHideAll' : 'lifeRecurringShowAll', { count: summary.entries.length })}
              </button>
            )}
          </div>
          <ul className="life-recurring-list">
            {shown.map((entry) => (
              <li key={entry.item.id} className="life-recurring-row">
                <div className="life-recurring-item">
                  <strong className="privacy-text">{entry.item.title}</strong>
                  <span className="life-recurring-meta">
                    {t(LIFE_LOG_REPEAT_KEYS[entry.repeatEvery])}
                    {entry.amount !== null && (
                      <> · <span className="privacy-text">{moneyText(entry.amount, summary.currency, language)}</span></>
                    )}
                  </span>
                </div>
                <div className="life-recurring-due">
                  <span className={entry.dueSoon || entry.endingSoon ? 'life-recurring-badge life-recurring-badge--soon' : 'life-recurring-badge'}>
                    {dueBadgeText(entry, language, t)}
                  </span>
                  {onEdit && (
                    <button type="button" className="life-button life-button--compact" onClick={() => onEdit(entry.item)}>
                      {t('lifeRecurringReviewAction')}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="life-recurring-subhead">
          <p className="life-muted">
            {soonest?.nextRenewal
              ? t('lifeRecurringNextRenewal', { title: soonest.item.title, date: dayText(soonest.nextRenewal, language) })
              : t('lifeRecurringNoneSoon')}
          </p>
          {hasMore && (
            <button type="button" className="life-button life-button--compact" onClick={() => setShowAll(true)}>
              {t('lifeRecurringShowAll', { count: summary.entries.length })}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default LifeLogRecurringSummary;
