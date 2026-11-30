import { useEffect, useRef, useState } from 'react';
import type { DuplicateEntryScan } from '../../services/api/aiService';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { formatEntryDay } from '../ShareLinks/shareLinkText';
import './DuplicateReview.css';

interface DuplicateReviewProps {
  readonly diaryId: number | null;
  /** Whether the scan reads all diaries and leaves those with AI off out, which its count then says. */
  readonly aiOffLeftOut?: boolean;
  readonly theme?: 'light' | 'dark';
  readonly language: Language;
  readonly t: TranslationFunction;
  readonly onFindDuplicates: (diaryId?: number) => Promise<DuplicateEntryScan | null>;
  readonly onDelete: (entryId: number) => void;
  readonly onNavigateToEntry: (date: string, index: number) => void;
}

function DuplicateReview({
  diaryId,
  aiOffLeftOut = false,
  theme,
  language,
  t,
  onFindDuplicates,
  onDelete,
  onNavigateToEntry,
}: Readonly<DuplicateReviewProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scan, setScan] = useState<DuplicateEntryScan | null>(null);
  const [failed, setFailed] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const isLight = theme === 'light';

  useEffect(() => {
    setIsOpen(false);
    setScan(null);
    setFailed(false);
  }, [diaryId]);

  useDialogFocus({
    isOpen,
    dialogRef,
    initialFocusRef: closeButtonRef,
    onClose: () => setIsOpen(false),
    returnFocusRef: triggerButtonRef,
  });

  const runScan = async () => {
    setIsOpen(true);
    setLoading(true);
    setFailed(false);
    setScan(null);
    const result = await onFindDuplicates(diaryId ?? undefined);
    setLoading(false);
    setFailed(result === null);
    setScan(result);
  };

  const leaveDialog = (action: () => void) => {
    setIsOpen(false);
    action();
  };

  return (
    <div className="duplicate-review">
      <button
        ref={triggerButtonRef}
        type="button"
        className={`duplicate-review-trigger ${isLight ? 'light' : 'dark'}`}
        onClick={() => void runScan()}
      >
        <span className="codicon codicon-copy" aria-hidden="true" />
        {t('findDuplicates')}
      </button>

      {isOpen && (
        <div className="duplicate-review-overlay">
          <button
            type="button"
            className="duplicate-review-backdrop"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setIsOpen(false)}
          />
          <div
            ref={dialogRef}
            className={`duplicate-review-dialog ${isLight ? 'light' : 'dark'}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="duplicate-review-title"
          >
            <header className="duplicate-review-header">
              <div>
                <h2 id="duplicate-review-title">{t('duplicateScanTitle')}</h2>
                <p>{t('duplicateScanDescription')}</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="duplicate-icon-button"
                aria-label={t('close')}
                title={t('close')}
                onClick={() => setIsOpen(false)}
              >
                <span className="codicon codicon-close" aria-hidden="true" />
              </button>
            </header>

            <div className="duplicate-review-content" aria-live="polite">
              {loading && <p className="duplicate-review-state">{t('scanningDuplicates')}</p>}
              {failed && (
                <div className="duplicate-review-state error" role="alert">
                  <p>{t('duplicateScanError')}</p>
                  <button type="button" onClick={() => void runScan()}>{t('tryAgain')}</button>
                </div>
              )}
              {scan && (
                <>
                  <p className="duplicate-scan-count">
                    {pluralPhrase(t, 'duplicateScanCount', scan.totalEntries, language, {
                      analyzed: scan.analyzedEntries.toLocaleString(language),
                    })}
                  </p>
                  {scan.truncated && <p className="duplicate-scan-limit">{t('duplicateScanLimited')}</p>}
                  {aiOffLeftOut && <p className="duplicate-scan-count">{t('diaryAiOffLeftOut')}</p>}
                  {scan.groups.length === 0 && (
                    <p className="duplicate-review-state">{t('noDuplicatesFound')}</p>
                  )}
                  {scan.groups.map((group) => (
                    <section className="duplicate-group" key={group.entries.map((entry) => entry.id).join('-')}>
                      <div className="duplicate-group-summary">
                        <strong>{t('duplicateConfidence', { confidence: group.confidence })}</strong>
                        <p>{group.reason}</p>
                      </div>
                      {group.entries.map((entry) => (
                        <article className="duplicate-entry-row" key={entry.id}>
                          <div className="duplicate-entry-copy">
                            <time dateTime={entry.date}>{formatEntryDay(entry.date, language)}</time>
                            <p className="privacy-text">{entry.content}</p>
                            {entry.tags.length > 0 && <small>{entry.tags.join(', ')}</small>}
                          </div>
                          <div className="duplicate-entry-actions">
                            <button
                              type="button"
                              title={t('openDuplicateEntry')}
                              aria-label={t('openDuplicateEntry')}
                              onClick={() => leaveDialog(() => onNavigateToEntry(entry.date, entry.index))}
                            >
                              <span className="codicon codicon-go-to-file" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="danger"
                              title={t('deleteDuplicateEntry')}
                              aria-label={t('deleteDuplicateEntry')}
                              onClick={() => leaveDialog(() => onDelete(entry.id))}
                            >
                              <span className="codicon codicon-trash" aria-hidden="true" />
                            </button>
                          </div>
                        </article>
                      ))}
                    </section>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DuplicateReview;
