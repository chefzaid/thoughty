import './NewEntriesBanner.css';

interface NewEntriesBannerProps {
  /** Whether new entries wait; the live region stays in place either way, so its message is announced. */
  readonly offered: boolean;
  readonly onShow: () => void;
  readonly t: (key: string) => string;
}

/**
 * "New entries from writers you follow · Show", over the feed while new entries wait. It never says how many:
 * the push it comes from names nothing, and quiet mode leaves counts out of the feed anyway.
 */
function NewEntriesBanner({ offered, onShow, t }: NewEntriesBannerProps) {
  return (
    <div className="feed-new-entries-region" aria-live="polite">
      {offered && (
        <div className="feed-new-entries">
          <span className="codicon codicon-arrow-up" aria-hidden="true" />
          <span>{t('feedNewEntries')}</span>
          <button type="button" onClick={onShow}>{t('feedShowNewEntries')}</button>
        </div>
      )}
    </div>
  );
}

export default NewEntriesBanner;
